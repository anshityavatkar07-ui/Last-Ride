export const OPENING_STORY = [
  {
    title: 'A SILENT MORNING',
    bgKey: 'ch1_key',
    characterKey: null,
    text: 'High above Silent Valley, the morning mist still clings to the pines. For ten years, the garage behind Kai’s house stayed locked—untouched since the night his father vanished on the final leg of the Horizon Championship.'
  },
  {
    title: 'KAI AND SHADOW 07',
    bgKey: 'menu_bg',
    characterKey: 'kai_portrait',
    text: 'At twenty-three, Kai finally opens the rusted shutter. Beneath a dust-covered canvas sits Shadow 07—a matte-black twin-cam racer marked with a faded orange racing stripe and a brass key taped beneath the fuel tank.'
  },
  {
    title: 'THE MYSTERIOUS LETTER',
    bgKey: 'menu_bg',
    characterKey: null,
    isLetter: true,
    letterQuote: '"The road doesn’t end where the map ends. Find me beyond the horizon."',
    text: 'Tucked inside his father’s worn leather gloves is a single envelope sealed with motor oil and mountain dust. Kai unfolds the parchment and reads the words written in steady, familiar ink:'
  },
  {
    title: 'RESTORING THE LEGEND',
    bgKey: 'ch1_key',
    characterKey: 'shadow07_garage',
    isRestoration: true,
    text: 'Three sleepless nights later, spark plugs fire, chrome exhaust headers hum, and Shadow 07 roars back to life. Kai straps on his helmet, checks the valley road ahead, and turns the throttle toward Chapter 1: Silent Valley.'
  }
];

export const CHAPTER_STORIES = {
  1: {
    intro: {
      title: 'CHAPTER 1: SILENT VALLEY',
      bgKey: 'ch1_key',
      briefing: 'Follow the pine valley trail through wooden bridges and mountain waterfalls. Chain stunts, watch changing mist and rain, and face Vance at the Valley Gate.',
      text: 'The valley road still remembers Shadow 07. Villagers wave as the familiar twin-cam rumble echoes off the timber bridges—and rumor spreads that a new rider is chasing the old Horizon trail.'
    },
    ending: {
      title: 'SILENT VALLEY CLEARED',
      bgKey: 'ch1_key',
      text: 'At the Valley Gate, Vance lowers his visor in respect. "Your old man rode that exact line ten years ago," he says, pointing east toward the scorched desert horizon. "If you’re really chasing him, head for Burning Sands."'
    }
  },
  2: {
    intro: {
      title: 'CHAPTER 2: BURNING SANDS',
      bgKey: 'ch2_key',
      briefing: 'Sandstorms cut visibility and reduce canyon grip. Refuel near abandoned pumps and outride Desert Viper Mara.',
      text: 'Red canyon walls swallow the skyline. Near a crooked gas station sign, Kai spots a faded Shadow 07 sticker stuck to an old fuel pump—proof his father stopped here before vanishing into the dusk.'
    },
    ending: {
      title: 'BURNING SANDS CLEARED',
      bgKey: 'ch2_key',
      text: 'Dust settles behind Shadow 07 as Mara pulls alongside at the canyon rim. "He rode straight through the storm toward the city lights," she tells Kai. "Be careful in the Neon District—wet steel bites hard."'
    }
  },
  3: {
    intro: {
      title: 'CHAPTER 3: NEON DISTRICT',
      bgKey: 'ch3_key',
      briefing: 'Heavy rain and thunderstorms lengthen braking distances on elevated expressways. Challenge Apex Phantom Kiro.',
      text: 'Towering glass skyscrapers pierce the storm clouds as neon signs shimmer across rain-soaked asphalt. An old mechanic under the overpass recognizes the orange tank stripe instantly.'
    },
    ending: {
      title: 'NEON DISTRICT CLEARED',
      bgKey: 'ch3_key',
      text: 'Kiro nods beneath the flashing streetlamps as rain beads off Kai’s jacket. "Nobody beats Shadow 07 on wet tarmac. Your father left a map fragment pointing north—straight over Frozen Pass."'
    }
  },
  4: {
    intro: {
      title: 'CHAPTER 4: FROZEN PASS',
      bgKey: 'ch4_key',
      briefing: 'Snowfall reduces traction on steep switchbacks. Upgrade tires and suspension, nail clean stunt landings, and outclimb Rourke.',
      text: 'Freezing wind howls across snow-draped pine ridges and frozen waterfalls. Every switchback climbs closer to the clouds—where one wrong landing could end the ride.'
    },
    ending: {
      title: 'FROZEN PASS CLEARED',
      bgKey: 'ch4_key',
      text: 'Through the clearing snowstorm, golden sunlight breaks over a distant coastline far below. Rourke points toward the glowing sea cliffs. "That’s it, kid. The Lighthouse Road—Beyond the Horizon."'
    }
  },
  5: {
    intro: {
      title: 'CHAPTER 5: BEYOND THE HORIZON',
      bgKey: 'ch5_key',
      briefing: 'The final coastal championship. Master dynamic weather, conserve nitro for the lighthouse straight, and race Horizon Champion Elena.',
      text: 'Salt air mixes with warm engine oil as Shadow 07 glides down toward the ocean cliffs. Ahead stands the old white lighthouse bathed in sunset gold—and the end of the map.'
    },
    ending: {
      title: 'BEYOND THE HORIZON',
      bgKey: 'ch5_key',
      text: 'Beyond the checkered flag at the lighthouse cliff, Kai cuts the engine. Beside the stone wall rests an identical vintage helmet—and a small garage journal filled with maps drawn for two riders. His father never stopped riding; he built the road ahead for Kai to find his own horizon.'
    }
  }
};

export const REST_STOP_DATA = {
  1: {
    campName: 'PINECREST OVERLOOK CAMP',
    bgKey: 'ch1_key',
    photoId: 'photo_ch1',
    photoTitle: 'Photograph #1: Father & Shadow 07 at Silent Bridge',
    photoCaption: 'Written on the back: "Wait for the mist to clear, son. Every mountain has a road over it."',
    diaryTitle: 'Diary Entry I — The Shed Door',
    diaryText: 'I smelled cedar smoke and old engine oil the moment I stopped here. An elderly woodcutter recognized Shadow 07’s exhaust note from ten summers ago—he said Dad stayed here by this very fire before heading into the canyons.',
    dialogue: [
      { speaker: 'KAI', line: 'The engine runs warm after those forest hills. Better let the twin-cam cool by the fire.' },
      { speaker: 'CAMP RADIO', line: 'Old local trail log: "Rider #07 passed Pinecrest at dawn. Left a framed photo under the wooden milepost."' },
      { speaker: 'KAI', line: 'There it is... Dad standing beside this exact bike, smiling right before the championship.' }
    ]
  },
  2: {
    campName: 'RUSTY PUMPS CANYON STOP',
    bgKey: 'ch2_key',
    photoId: 'photo_ch2',
    photoTitle: 'Photograph #2: Sunset at Red Arch Station',
    photoCaption: 'Written on the back: "Fuel runs dry, courage doesn’t. Keep shifting up."',
    diaryTitle: 'Diary Entry II — Dust & Brass',
    diaryText: 'Beneath the cracked awning of the abandoned gas station, someone etched "07" into the wooden counter. Mara told me Dad helped pull a stranded courier out of a sandstorm here before riding north at midnight.',
    dialogue: [
      { speaker: 'KAI', line: 'Red canyon dust gets into every bolt. Good thing there’s clean oil and spare rags in the saddlebag.' },
      { speaker: 'KAI', line: 'Look at this Polaroid pinned inside the fuse box—Dad and an old desert mechanic laughing beside the pumps.' }
    ]
  },
  3: {
    campName: 'UNDERPASS NEON SHELTER',
    bgKey: 'ch3_key',
    photoId: 'photo_ch3',
    photoTitle: 'Photograph #3: Midnight Rain Over Neon Bay',
    photoCaption: 'Written on the back: "Even in storm light, look ten meters ahead of your front tire."',
    diaryTitle: 'Diary Entry III — Sparks in the Rain',
    diaryText: 'Steam hisses off the exhaust headers under the dry concrete overpass while rain hammers the expressway above. The old tuner down the block handed me a wrapped photograph Dad left in pawn for rain tires.',
    dialogue: [
      { speaker: 'OVERPASS MECHANIC', line: 'Saw that orange tank stripe and knew it had to be his boy. Your dad rode like lightning.' },
      { speaker: 'KAI', line: 'Thank you for keeping this safe. One step closer to the northern pass.' }
    ]
  },
  4: {
    campName: 'TIMBERLINE HEARTH CABIN',
    bgKey: 'ch4_key',
    photoId: 'photo_ch4',
    photoTitle: 'Photograph #4: Frozen Falls Summit',
    photoCaption: 'Written on the back: "Cold hands, steady heart. The sea is right on the other side."',
    diaryTitle: 'Diary Entry IV — Above the Snowline',
    diaryText: 'Outside, snowstorms rattle the pine shutters. Inside, the woodstove crackles. Hanging above the mantle map is a route line drawn in red grease pencil—from this cabin straight down to the Lighthouse Coast.',
    dialogue: [
      { speaker: 'KAI', line: 'My gloves are frozen stiff, but the fire brings the feeling right back.' },
      { speaker: 'KAI', line: 'This map ends at the ocean cliffs. Beyond the Horizon isn’t a rumor—it’s a real place.' }
    ]
  },
  5: {
    campName: 'LIGHTHOUSE CLIFF CAMP',
    bgKey: 'ch5_key',
    photoId: 'photo_ch5',
    photoTitle: 'Photograph #5: Beyond the Horizon',
    photoCaption: 'Written on the back: "To Kai — The road was always ours to share."',
    diaryTitle: 'Diary Entry V — Where the Map Ends',
    diaryText: 'Salt spray drifts across the cliffside grass as the lighthouse beam sweeps the golden ocean. Shadow 07 idles quietly beside the stone wall. For the first time in ten years, I’m not chasing a ghost—I’m riding my own race.',
    dialogue: [
      { speaker: 'KAI', line: 'One last tune-up before facing Elena at the championship finish line.' },
      { speaker: 'KAI', line: 'Look at the sunset over the water... Dad, I made it.' }
    ]
  }
};
