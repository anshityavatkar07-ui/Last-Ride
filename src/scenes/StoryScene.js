import Phaser from 'phaser';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants.js';
import { CHAPTER_STORIES, OPENING_STORY } from '../data/story.js';
import { getChapterById } from '../data/chapters.js';
import { saveSystem } from '../systems/SaveSystem.js';
import { audioSystem } from '../systems/AudioSystem.js';
import { createButton, createPanel, fadeInScene, fadeToScene } from '../ui/UIHelper.js';

export class StoryScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.STORY });
  }

  init(data) {
    this.mode = data.mode || 'opening'; // 'opening' | 'chapter_intro' | 'chapter_ending'
    this.chapterId = data.chapterId || 1;
    this.targetLevelId = data.targetLevelId || 1;
    this.replayOnly = Boolean(data.replayOnly);
  }

  create() {
    fadeInScene(this);
    audioSystem.stopEngine();

    this.beats = this.buildBeats();
    this.beatIndex = 0;
    this.typingDone = false;
    this.fullText = '';
    this.charPos = 0;

    this.bgImage = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu_bg');
    this.bgImage.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    // Cinematic dark bottom gradient + top letterbox bars
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x06080e, 0x06080e, 0x06080e, 0x06080e, 0.35, 0.35, 0.94, 0.94);
    shade.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    this.add.rectangle(GAME_WIDTH / 2, 34, GAME_WIDTH, 68, 0x05070c, 0.95);
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 24, GAME_WIDTH, 48, 0x05070c, 0.95);

    // Character / Bike showcase sprite
    this.charSprite = this.add.image(GAME_WIDTH * 0.78, GAME_HEIGHT * 0.44, 'kai_portrait').setVisible(false);

    // Letter parchment card (used on letter beat)
    this.letterContainer = this.add.container(GAME_WIDTH / 2, 340).setVisible(false);
    const parchment = this.add.graphics();
    parchment.fillStyle(0xf3e5c8, 0.96);
    parchment.fillRoundedRect(-440, -145, 880, 290, 12);
    parchment.lineStyle(4, 0x8c6239, 0.9);
    parchment.strokeRoundedRect(-440, -145, 880, 290, 12);
    const wax = this.add.circle(360, 95, 26, 0x991b1b, 0.9);
    const quoteText = this.add.text(0, -15, '', {
      fontFamily: FONTS.display,
      fontSize: '30px',
      fontStyle: 'italic',
      color: '#3b2412',
      align: 'center',
      wordWrap: { width: 760 }
    }).setOrigin(0.5);
    const sigText = this.add.text(280, 88, '— Dad', {
      fontFamily: FONTS.display,
      fontSize: '24px',
      color: '#5c3a1e'
    }).setOrigin(0.5);
    this.letterContainer.add([parchment, wax, quoteText, sigText]);
    this.letterQuoteText = quoteText;

    // Restoration badge
    this.restoreBadge = this.add.text(GAME_WIDTH * 0.78, 175, 'SHADOW 07 RESTORED', {
      fontFamily: FONTS.hud,
      fontSize: '26px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 4
    }).setOrigin(0.5).setVisible(false);

    // Narrative panel at bottom
    createPanel(this, GAME_WIDTH / 2, GAME_HEIGHT - 210, 1480, 260, {
      fillColor: 0x0b101a,
      fillAlpha: 0.9,
      borderColor: 0x334155,
      radius: 16
    });

    this.chapterTag = this.add.text(275, GAME_HEIGHT - 308, '', {
      fontFamily: FONTS.hud,
      fontSize: '24px',
      fontStyle: 'bold',
      color: COLORS.accentOrangeHex,
      letterSpacing: 4
    });

    this.storyText = this.add.text(275, GAME_HEIGHT - 266, '', {
      fontFamily: FONTS.body,
      fontSize: '25px',
      color: '#f1f5f9',
      lineSpacing: 10,
      wordWrap: { width: 1350 }
    });

    this.briefingText = this.add.text(275, GAME_HEIGHT - 146, '', {
      fontFamily: FONTS.hud,
      fontSize: '21px',
      color: '#fde68a',
      wordWrap: { width: 1120 }
    });

    this.nextBtn = createButton(this, GAME_WIDTH - 340, GAME_HEIGHT - 118, 220, 56, 'CONTINUE', () => {
      this.handleAdvance();
    }, { primary: true, fontSize: 21 });

    createButton(this, GAME_WIDTH - 140, 60, 170, 46, 'SKIP STORY', () => {
      this.finishStory();
    }, { fontSize: 16 });

    this.input.keyboard.on('keydown-SPACE', () => this.handleAdvance());
    this.input.keyboard.on('keydown-ENTER', () => this.handleAdvance());

    this.showBeat(0);
  }

  buildBeats() {
    if (this.mode === 'opening') {
      return OPENING_STORY;
    }
    const chStory = CHAPTER_STORIES[this.chapterId] || CHAPTER_STORIES[1];
    if (this.mode === 'chapter_ending') {
      return [{
        title: chStory.ending.title,
        bgKey: chStory.ending.bgKey,
        characterKey: 'kai_hero',
        text: chStory.ending.text
      }];
    }
    const ch = getChapterById(this.chapterId);
    return [{
      title: chStory.intro.title || ch.title,
      bgKey: chStory.intro.bgKey,
      characterKey: 'kai_portrait',
      briefing: `MISSION BRIEFING: ${chStory.intro.briefing}`,
      text: chStory.intro.text
    }];
  }

  showBeat(idx) {
    this.beatIndex = idx;
    const beat = this.beats[idx];
    this.bgImage.setTexture(beat.bgKey || 'menu_bg');
    this.bgImage.setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    if (beat.characterKey) {
      this.charSprite.setTexture(beat.characterKey).setVisible(true);
      if (beat.characterKey === 'shadow07_garage') {
        this.charSprite.setPosition(GAME_WIDTH / 2, 375).setScale(0.75);
      } else {
        this.charSprite.setPosition(GAME_WIDTH * 0.82, 435).setScale(0.72);
      }
      this.charSprite.setAlpha(0);
      this.tweens.add({ targets: this.charSprite, alpha: 1, duration: 420 });
    } else {
      this.charSprite.setVisible(false);
    }

    if (beat.isLetter) {
      this.letterContainer.setVisible(true).setAlpha(0);
      this.letterQuoteText.setText(beat.letterQuote || '');
      this.tweens.add({ targets: this.letterContainer, alpha: 1, y: 330, duration: 480 });
    } else {
      this.letterContainer.setVisible(false);
    }

    this.restoreBadge.setVisible(Boolean(beat.isRestoration));
    this.chapterTag.setText(beat.title || '');
    this.briefingText.setText(beat.briefing || '');

    this.fullText = beat.text || '';
    this.charPos = 0;
    this.typingDone = false;
    this.storyText.setText('');

    if (this.typeTimer) this.typeTimer.remove(false);
    this.typeTimer = this.time.addEvent({
      delay: 18,
      repeat: Math.max(0, this.fullText.length - 1),
      callback: () => {
        this.charPos += 1;
        this.storyText.setText(this.fullText.slice(0, this.charPos));
        if (this.charPos >= this.fullText.length) {
          this.typingDone = true;
        }
      }
    });

    const isLast = idx >= this.beats.length - 1;
    this.nextBtn.setLabel(isLast ? (this.mode === 'chapter_ending' || this.replayOnly ? 'FINISH' : 'START RIDE') : 'NEXT');
  }

  handleAdvance() {
    if (!this.typingDone) {
      if (this.typeTimer) this.typeTimer.remove(false);
      this.storyText.setText(this.fullText);
      this.typingDone = true;
      return;
    }
    if (this.beatIndex + 1 < this.beats.length) {
      this.showBeat(this.beatIndex + 1);
    } else {
      this.finishStory();
    }
  }

  finishStory() {
    if (this.typeTimer) this.typeTimer.remove(false);
    if (this.mode === 'opening') {
      saveSystem.markIntroSeen();
      if (this.replayOnly) {
        fadeToScene(this, SCENE_KEYS.MAIN_MENU);
      } else {
        saveSystem.markChapterStorySeen(1);
        fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.targetLevelId || 1 });
      }
      return;
    }
    if (this.mode === 'chapter_intro') {
      saveSystem.markChapterStorySeen(this.chapterId);
      fadeToScene(this, SCENE_KEYS.GAME, { levelId: this.targetLevelId });
      return;
    }
    if (this.mode === 'chapter_ending' && this.chapterId < 5 && this.targetLevelId) {
      fadeToScene(this, SCENE_KEYS.STORY, {
        mode: 'chapter_intro',
        chapterId: this.chapterId + 1,
        targetLevelId: this.targetLevelId
      });
      return;
    }
    fadeToScene(this, SCENE_KEYS.LEVEL_SELECT, { chapterId: this.chapterId });
  }
}
