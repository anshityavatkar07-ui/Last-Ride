Add-Type -AssemblyName System.Drawing

$srcDir = Join-Path $PSScriptRoot "..\AI GAME ASSEST"
$outBase = Join-Path $PSScriptRoot "..\public\assets"

$dirs = @(
    "backgrounds",
    "characters",
    "sprites",
    "collectibles",
    "obstacles",
    "vfx"
)
foreach ($d in $dirs) {
    $p = Join-Path $outBase $d
    if (-not (Test-Path $p)) { New-Item -ItemType Directory -Path $p -Force | Out-Null }
}

function Save-Jpeg {
    param($bmp, $path, [int]$quality = 90)
    $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
    $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
    $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, $quality)
    $bmp.Save($path, $codec, $encParams)
}

function Resize-Crop-SaveJpeg {
    param($srcFile, $destFile, [int]$targetW, [int]$targetH, [double]$cropBottomRatio = 0.94)
    $src = [System.Drawing.Image]::FromFile((Join-Path $srcDir $srcFile))
    $cropH = [int]($src.Height * $cropBottomRatio)
    $cropW = [int]($cropH * ($targetW / [double]$targetH))
    if ($cropW -gt $src.Width) { $cropW = $src.Width }
    $cropX = [int](($src.Width - $cropW) / 2)
    $dst = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $targetW, $targetH)), (New-Object System.Drawing.Rectangle($cropX, 0, $cropW, $cropH)), [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    $src.Dispose()
    Save-Jpeg $dst $destFile 90
    $dst.Dispose()
}

function Make-SeamlessMirrored {
    param($srcFile, $destFile, [int]$halfW, [int]$targetH, [int]$srcY, [int]$srcH, [bool]$isPng = $false, [bool]$featherTop = $false)
    $src = [System.Drawing.Image]::FromFile((Join-Path $srcDir $srcFile))
    $fmt = if ($isPng) { [System.Drawing.Imaging.PixelFormat]::Format32bppArgb } else { [System.Drawing.Imaging.PixelFormat]::Format24bppRgb }
    $dst = New-Object System.Drawing.Bitmap(($halfW * 2), $targetH, $fmt)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    $useW = [int]($src.Width * 0.96)
    $srcRect = New-Object System.Drawing.Rectangle(0, $srcY, $useW, $srcH)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $halfW, $targetH)), $srcRect, [System.Drawing.GraphicsUnit]::Pixel)

    # Mirrored right half for 100% seamless TileSprite scrolling
    $g.TranslateTransform(($halfW * 2), 0)
    $g.ScaleTransform(-1, 1)
    $g.DrawImage($src, (New-Object System.Drawing.Rectangle(0, 0, $halfW, $targetH)), $srcRect, [System.Drawing.GraphicsUnit]::Pixel)
    $g.ResetTransform()
    $g.Dispose()
    $src.Dispose()

    if ($isPng -and $featherTop) {
        $rect = New-Object System.Drawing.Rectangle(0, 0, $dst.Width, $dst.Height)
        $bmpData = $dst.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadWrite, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $bytes = New-Object byte[] ($bmpData.Stride * $dst.Height)
        [System.Runtime.InteropServices.Marshal]::Copy($bmpData.Scan0, $bytes, 0, $bytes.Length)
        $fadeRows = [int]($dst.Height * 0.42)
        for ($y = 0; $y -lt $fadeRows; $y++) {
            $t = $y / [double]$fadeRows
            $factor = 0.5 - 0.5 * [Math]::Cos([Math]::PI * $t)
            $rowOffset = $y * $bmpData.Stride
            for ($x = 0; $x -lt $dst.Width; $x++) {
                $idx = $rowOffset + ($x * 4) + 3
                $bytes[$idx] = [byte]([int]($bytes[$idx] * $factor))
            }
        }
        [System.Runtime.InteropServices.Marshal]::Copy($bytes, 0, $bmpData.Scan0, $bytes.Length)
        $dst.UnlockBits($bmpData)
    }

    if ($isPng) {
        $dst.Save($destFile, [System.Drawing.Imaging.ImageFormat]::Png)
    } else {
        Save-Jpeg $dst $destFile 88
    }
    $dst.Dispose()
}

function Trim-TransparentBitmap {
    param([System.Drawing.Bitmap]$bmp, [int]$pad = 4)
    $rect = New-Object System.Drawing.Rectangle(0, 0, $bmp.Width, $bmp.Height)
    $data = $bmp.LockBits($rect, [System.Drawing.Imaging.ImageLockMode]::ReadOnly, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $bytes = New-Object byte[] ($data.Stride * $bmp.Height)
    [System.Runtime.InteropServices.Marshal]::Copy($data.Scan0, $bytes, 0, $bytes.Length)
    $bmp.UnlockBits($data)

    $minX = $bmp.Width; $minY = $bmp.Height; $maxX = -1; $maxY = -1
    for ($y = 0; $y -lt $bmp.Height; $y++) {
        $row = $y * $data.Stride
        for ($x = 0; $x -lt $bmp.Width; $x++) {
            if ($bytes[$row + ($x * 4) + 3] -gt 12) {
                if ($x -lt $minX) { $minX = $x }
                if ($x -gt $maxX) { $maxX = $x }
                if ($y -lt $minY) { $minY = $y }
                if ($y -gt $maxY) { $maxY = $y }
            }
        }
    }
    if ($maxX -lt $minX) { return $bmp.Clone() }
    $minX = [Math]::Max(0, $minX - $pad)
    $minY = [Math]::Max(0, $minY - $pad)
    $maxX = [Math]::Min($bmp.Width - 1, $maxX + $pad)
    $maxY = [Math]::Min($bmp.Height - 1, $maxY + $pad)
    $w = $maxX - $minX + 1
    $h = $maxY - $minY + 1
    $out = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($out)
    $g.DrawImage($bmp, (New-Object System.Drawing.Rectangle(0, 0, $w, $h)), (New-Object System.Drawing.Rectangle($minX, $minY, $w, $h)), [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    return $out
}

function Resize-Png {
    param([System.Drawing.Bitmap]$src, [int]$maxDim)
    $scale = [Math]::Min($maxDim / [double]$src.Width, $maxDim / [double]$src.Height)
    if ($scale -ge 1.0) { return $src.Clone() }
    $w = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
    $h = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))
    $dst = New-Object System.Drawing.Bitmap($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($dst)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($src, 0, 0, $w, $h)
    $g.Dispose()
    return $dst
}

function Clean-CornerWatermark {
    param([System.Drawing.Bitmap]$bmp, [int]$cornerSize = 90)
    for ($y = [Math]::Max(0, $bmp.Height - $cornerSize); $y -lt $bmp.Height; $y++) {
        for ($x = [Math]::Max(0, $bmp.Width - $cornerSize); $x -lt $bmp.Width; $x++) {
            $bmp.SetPixel($x, $y, [System.Drawing.Color]::FromArgb(0, 0, 0, 0))
        }
    }
}

Write-Host "1. Processing menu and chapter key artworks..."
Resize-Crop-SaveJpeg "Gemini_Generated_Image_913e9c80b4216ac0.png" (Join-Path $outBase "backgrounds\menu_bg.jpg") 1920 1080 0.94
Resize-Crop-SaveJpeg "Gemini_Generated_Image_128de3ebd80d3505.png" (Join-Path $outBase "backgrounds\ch1_key.jpg") 1920 1080 0.94
Resize-Crop-SaveJpeg "Gemini_Generated_Image_d9aa30bbc3d52382.png" (Join-Path $outBase "backgrounds\ch2_key.jpg") 1920 1080 0.94
Resize-Crop-SaveJpeg "Gemini_Generated_Image_a21f98c6f34c2367.png" (Join-Path $outBase "backgrounds\ch3_key.jpg") 1920 1080 0.94
Resize-Crop-SaveJpeg "Gemini_Generated_Image_abc481df3942ac19.png" (Join-Path $outBase "backgrounds\ch4_key.jpg") 1920 1080 0.94
Resize-Crop-SaveJpeg "Gemini_Generated_Image_7b16573934496538.png" (Join-Path $outBase "backgrounds\ch5_key.jpg") 1920 1080 0.94

Write-Host "2. Generating seamless parallax layers for all 5 chapters..."
# Chapter 1: Silent Valley
Make-SeamlessMirrored "Gemini_Generated_Image_128de3ebd80d3505.png" (Join-Path $outBase "backgrounds\ch1_far.jpg") 1600 900 0 880 $false $false
Make-SeamlessMirrored "Gemini_Generated_Image_128de3ebd80d3505.png" (Join-Path $outBase "backgrounds\ch1_mid.png") 1600 620 400 720 $true $true

# Chapter 2: Burning Sands
Make-SeamlessMirrored "Gemini_Generated_Image_d9aa30bbc3d52382.png" (Join-Path $outBase "backgrounds\ch2_far.jpg") 1600 900 0 880 $false $false
Make-SeamlessMirrored "Gemini_Generated_Image_d9aa30bbc3d52382.png" (Join-Path $outBase "backgrounds\ch2_mid.png") 1600 620 400 690 $true $true

# Chapter 3: Neon District
Make-SeamlessMirrored "Gemini_Generated_Image_a21f98c6f34c2367.png" (Join-Path $outBase "backgrounds\ch3_far.jpg") 1600 900 0 920 $false $false
Make-SeamlessMirrored "Gemini_Generated_Image_a21f98c6f34c2367.png" (Join-Path $outBase "backgrounds\ch3_mid.png") 1600 640 360 760 $true $true

# Chapter 4: Frozen Pass
Make-SeamlessMirrored "Gemini_Generated_Image_abc481df3942ac19.png" (Join-Path $outBase "backgrounds\ch4_far.jpg") 1600 900 0 880 $false $false
Make-SeamlessMirrored "Gemini_Generated_Image_abc481df3942ac19.png" (Join-Path $outBase "backgrounds\ch4_mid.png") 1600 620 400 700 $true $true

# Chapter 5: Beyond the Horizon (uses dedicated sky + transparent cliff/lighthouse midground!)
Make-SeamlessMirrored "Gemini_Generated_Image_5627df099727f740.png" (Join-Path $outBase "backgrounds\ch5_far.jpg") 1600 900 0 1440 $false $false
Make-SeamlessMirrored "Gemini_Generated_Image_5627df099727f740 (1).png" (Join-Path $outBase "backgrounds\ch5_mid.png") 1600 680 180 1010 $true $false

# Foreground roadside layer (transparent alpha)
Make-SeamlessMirrored "Gemini_Generated_Image_5627df099727f740 (2).png" (Join-Path $outBase "backgrounds\fg_roadside.png") 1400 320 980 510 $true $false

Write-Host "3. Processing character and motorcycle sprites..."
# Kai portrait (crop first pose from turnaround)
$kaiSheet = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_d405001d58f26caa.png"))
$kaiCrop = New-Object System.Drawing.Bitmap(620, 1400, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gk = [System.Drawing.Graphics]::FromImage($kaiCrop)
$gk.DrawImage($kaiSheet, (New-Object System.Drawing.Rectangle(0, 0, 620, 1400)), (New-Object System.Drawing.Rectangle(60, 60, 620, 1400)), [System.Drawing.GraphicsUnit]::Pixel)
$gk.Dispose()
$kaiTrim = Trim-TransparentBitmap $kaiCrop 10
$kaiFinal = Resize-Png $kaiTrim 640
$kaiFinal.Save((Join-Path $outBase "characters\kai_portrait.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$kaiFinal.Dispose(); $kaiTrim.Dispose(); $kaiCrop.Dispose()

# Kai 3/4 pose for story/ending
$kai34 = New-Object System.Drawing.Bitmap(640, 1420, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gk2 = [System.Drawing.Graphics]::FromImage($kai34)
$gk2.DrawImage($kaiSheet, (New-Object System.Drawing.Rectangle(0, 0, 640, 1420)), (New-Object System.Drawing.Rectangle(2040, 60, 640, 1420)), [System.Drawing.GraphicsUnit]::Pixel)
$gk2.Dispose()
$kai34Trim = Trim-TransparentBitmap $kai34 10
$kai34Final = Resize-Png $kai34Trim 640
$kai34Final.Save((Join-Path $outBase "characters\kai_hero.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$kai34Final.Dispose(); $kai34Trim.Dispose(); $kai34.Dispose(); $kaiSheet.Dispose()

# Shadow 07 Garage high-res sprite
$bikeRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_38fd6ac84266bc94.png"))
$bikeTrim = Trim-TransparentBitmap $bikeRaw 12
$bikeFinal = Resize-Png $bikeTrim 1100
$bikeFinal.Save((Join-Path $outBase "sprites\shadow07_garage.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$bikeFinal.Dispose(); $bikeTrim.Dispose(); $bikeRaw.Dispose()

# Kai riding Shadow 07 4x4 spritesheet -> 1024x1024 (256x256 per cell)
$rideRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_6031f5fef07f653c.png"))
Clean-CornerWatermark $rideRaw 70
$rideOut = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gr = [System.Drawing.Graphics]::FromImage($rideOut)
$gr.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gr.DrawImage($rideRaw, 0, 0, 1024, 1024)
$gr.Dispose(); $rideRaw.Dispose()
$rideOut.Save((Join-Path $outBase "sprites\kai_bike_sheet.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$rideOut.Dispose()

# Bike-only 4x4 spritesheet -> 1024x1024 (256x256 per cell)
$bikeSheetRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_132080650c5a6db7.png"))
Clean-CornerWatermark $bikeSheetRaw 70
$bikeSheetOut = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gbs = [System.Drawing.Graphics]::FromImage($bikeSheetOut)
$gbs.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gbs.DrawImage($bikeSheetRaw, 0, 0, 1024, 1024)
$gbs.Dispose(); $bikeSheetRaw.Dispose()
$bikeSheetOut.Save((Join-Path $outBase "sprites\bike_only_sheet.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$bikeSheetOut.Dispose()

Write-Host "4. Slicing collectibles..."
$collRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_3e120fe946921cdd.png"))
Clean-CornerWatermark $collRaw 130
$collNames = @("coin", "fuel_can", "nitro_bottle", "mystery_key")
for ($i = 0; $i -lt 4; $i++) {
    $cx = ($i % 2) * 1024
    $cy = [int][Math]::Floor($i / 2) * 1024
    $cell = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $gc = [System.Drawing.Graphics]::FromImage($cell)
    $gc.DrawImage($collRaw, (New-Object System.Drawing.Rectangle(0, 0, 1024, 1024)), (New-Object System.Drawing.Rectangle($cx, $cy, 1024, 1024)), [System.Drawing.GraphicsUnit]::Pixel)
    $gc.Dispose()
    $trim = Trim-TransparentBitmap $cell 8
    $sized = Resize-Png $trim 160
    $sized.Save((Join-Path $outBase "collectibles\$($collNames[$i]).png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $sized.Dispose(); $trim.Dispose(); $cell.Dispose()
}
$collRaw.Dispose()

Write-Host "5. Slicing obstacles..."
$obsRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_b76bb1ed3bbf0fa5.png"))
$cellW = [int]($obsRaw.Width / 4)
$cellH = [int]($obsRaw.Height / 3)
$obsNames = @(
    "rock", "boulder", "crate", "broken_fence",
    "barrier", "cone", "oil_spill", "broken_bridge",
    "ramp", "spikes", "fallen_tree", "warning_sign"
)
for ($i = 0; $i -lt 12; $i++) {
    $col = $i % 4
    $row = [int][Math]::Floor($i / 4)
    $cell = New-Object System.Drawing.Bitmap($cellW, $cellH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $go = [System.Drawing.Graphics]::FromImage($cell)
    $go.DrawImage($obsRaw, (New-Object System.Drawing.Rectangle(0, 0, $cellW, $cellH)), (New-Object System.Drawing.Rectangle(($col * $cellW), ($row * $cellH), $cellW, $cellH)), [System.Drawing.GraphicsUnit]::Pixel)
    $go.Dispose()
    $trim = Trim-TransparentBitmap $cell 6
    $sized = Resize-Png $trim 220
    $sized.Save((Join-Path $outBase "obstacles\$($obsNames[$i]).png"), [System.Drawing.Imaging.ImageFormat]::Png)
    $sized.Dispose(); $trim.Dispose(); $cell.Dispose()
}
$obsRaw.Dispose()

Write-Host "6. Processing VFX spritesheet..."
$vfxRaw = New-Object System.Drawing.Bitmap((Join-Path $srcDir "Gemini_Generated_Image_d327c93f9ebf25a6.png"))
Clean-CornerWatermark $vfxRaw 120
$vfxOut = New-Object System.Drawing.Bitmap(1024, 1024, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gv = [System.Drawing.Graphics]::FromImage($vfxOut)
$gv.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$gv.DrawImage($vfxRaw, 0, 0, 1024, 1024)
$gv.Dispose(); $vfxRaw.Dispose()
$vfxOut.Save((Join-Path $outBase "vfx\vfx_sheet.png"), [System.Drawing.Imaging.ImageFormat]::Png)
$vfxOut.Dispose()

Write-Host "Asset preparation complete!"
