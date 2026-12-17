Add-Type -AssemblyName System.Drawing

$outDir = Join-Path $PSScriptRoot "..\public\icons"
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir -Force | Out-Null }

$bgImg = [System.Drawing.Image]::FromFile((Join-Path $PSScriptRoot "..\public\assets\backgrounds\ch1_key.jpg"))
$bikeImg = [System.Drawing.Image]::FromFile((Join-Path $PSScriptRoot "..\public\assets\sprites\shadow07_garage.png"))

function Create-AppIcon {
    param([int]$size, [string]$destPath)
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality

    # Center-crop menu background sunset
    $cropSize = $bgImg.Height
    $cropX = [int](($bgImg.Width - $cropSize) / 2)
    $g.DrawImage($bgImg, (New-Object System.Drawing.Rectangle(0, 0, $size, $size)), (New-Object System.Drawing.Rectangle($cropX, 0, $cropSize, $cropSize)), [System.Drawing.GraphicsUnit]::Pixel)

    # Dark charcoal radial-style gradient vignette
    $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(145, 17, 24, 32))
    $g.FillRectangle($brush, 0, 0, $size, $size)
    $brush.Dispose()

    # Racing orange ring border
    $pad = [int]($size * 0.04)
    $pen = New-Object System.Drawing.Pen([System.Drawing.Color]::FromArgb(245, 231, 139, 66), [float]([Math]::Max(3, $size * 0.03)))
    $g.DrawEllipse($pen, $pad, $pad, $size - $pad * 2, $size - $pad * 2)
    $pen.Dispose()

    # Overlay Shadow 07 bike prominently
    $bw = [int]($size * 0.84)
    $bh = [int]($bw * ($bikeImg.Height / [double]$bikeImg.Width))
    $bx = [int](($size - $bw) / 2)
    $by = [int](($size - $bh) / 2 + $size * 0.04)
    $g.DrawImage($bikeImg, $bx, $by, $bw, $bh)

    $g.Dispose()
    $bmp.Save($destPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

Create-AppIcon 192 (Join-Path $outDir "icon-192.png")
Create-AppIcon 512 (Join-Path $outDir "icon-512.png")
Create-AppIcon 180 (Join-Path $outDir "apple-touch-icon.png")

$bgImg.Dispose()
$bikeImg.Dispose()
Write-Host "PWA icons generated!"
