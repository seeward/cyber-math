const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

let game;
let player;
let cursors;
let activeShape;
let shapesGroup;
let collectiblesGroup;
let currentLevelIndex = 0;
let score = 0;
let scoreText;

const shapeCalculations = {
    square: { area: (s) => s * s, perimeter: (s) => 4 * s },
    circle: { area: (r) => Math.PI * r * r, perimeter: (r) => 2 * Math.PI * r },
    triangle: {
        area: (data) => 0.5 * data.base * data.height,
        perimeter: (data) => data.base + 2 * Math.sqrt(Math.pow(data.height, 2) + Math.pow(data.base / 2, 2))
    },
    cube: { faceArea: (s) => s * s, surfaceArea: (s) => 6 * s * s, volume: (s) => s * s * s },
    sphere: { surfaceArea: (r) => 4 * Math.PI * r * r, volume: (r) => (4/3) * Math.PI * Math.pow(r, 3) }
};

function preload() {
    this.load.image('tiles', 'assets/Tilesheet/monochrome-transparent.png');
    this.load.plugin('rexcrtpipelineplugin', 'https://raw.githubusercontent.com/rexrainbow/phaser3-rex-notes/master/dist/rexcrtpipelineplugin.min.js', true);
}

function create() {
    game = this;
    this.cameras.main.setBackgroundColor('#0a1f44');
    cursors = this.input.keyboard.createCursorKeys();

    createPlayerTexture(this);
    createShapeTextures(this);
    createCollectibleTextures(this);

    setupModal();
    this.plugins.get('rexcrtpipelineplugin').add(this.cameras.main);

    // Score Text
    scoreText = this.add.text(10, 10, 'Score: 0', { fontSize: '20px', fill: '#0f0' }).setScrollFactor(0);

    loadLevel(this, currentLevelIndex);
}

function update() {
    if (game.physics.world.isPaused) return;
    player.setVelocity(0);
    if (cursors.left.isDown) player.setVelocityX(-160);
    else if (cursors.right.isDown) player.setVelocityX(160);
    if (cursors.up.isDown) player.setVelocityY(-160);
    else if (cursors.down.isDown) player.setVelocityY(160);
}

function loadLevel(scene, levelIndex) {
    if (levelIndex >= levels.length) {
        scene.add.text(400, 300, 'You have cleared all floors!', { fontSize: '32px', fill: '#0f0' }).setOrigin(0.5);
        return;
    }
    const levelData = levels[levelIndex];
    const map = scene.make.tilemap({ data: levelData.tilemap, tileWidth: 16, tileHeight: 16 });
    const tileset = map.addTilesetImage('tiles', null, 16, 16, 0, 0);
    const layer = map.createLayer(0, tileset, 0, 0);
    layer.setTint(0x0d2a59);
    map.setCollision([1, 2, 3, 10, 11, 12]);

    if (!player) {
        player = scene.physics.add.sprite(levelData.playerStart.x, levelData.playerStart.y, 'player');
    } else {
        player.setPosition(levelData.playerStart.x, levelData.playerStart.y);
    }

    scene.physics.add.collider(player, layer);
    scene.physics.world.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    player.setCollideWorldBounds(true);

    scene.cameras.main.setBounds(0, 0, map.widthInPixels, map.heightInPixels);
    scene.cameras.main.startFollow(player, true, 0.5, 0.5);

    if (shapesGroup) shapesGroup.clear(true, true);
    shapesGroup = scene.physics.add.staticGroup();
    levelData.shapes.forEach(shapeInfo => {
        const shapeSprite = shapesGroup.create(shapeInfo.x, shapeInfo.y, shapeInfo.type).setName(shapeInfo.type).setInteractive();
        Object.keys(shapeInfo.data).forEach(key => shapeSprite.setData(key, shapeInfo.data[key]));
    });
    scene.physics.add.collider(player, shapesGroup, handleShapeCollision, null, scene);

    // Create collectibles
    if (collectiblesGroup) collectiblesGroup.clear(true, true);
    collectiblesGroup = scene.physics.add.staticGroup();
    if(levelData.collectibles) {
        levelData.collectibles.forEach(chip => {
            collectiblesGroup.create(chip.x, chip.y, 'datachip');
        });
    }
    scene.physics.add.overlap(player, collectiblesGroup, handleCollectibleCollision, null, scene);
}

function handleCollectibleCollision(player, chip) {
    chip.destroy();
    score += 100;
    scoreText.setText('Score: ' + score);
}

function handleShapeCollision(player, shape) {
    activeShape = shape;
    game.physics.world.pause();
    player.body.enable = false;
    const modal = document.getElementById('challenge-modal');
    const form = document.getElementById('challenge-form');
    const shapeNameEl = document.getElementById('shape-name');
    const areaGroup = form.area.parentElement;
    const volumeGroup = document.getElementById('volume-group');
    const calc = shapeCalculations[shape.name];
    shapeNameEl.textContent = shape.name;
    areaGroup.style.display = calc.faceArea || calc.area ? 'block' : 'none';
    volumeGroup.style.display = calc.volume ? 'block' : 'none';
    ShapeRenderer.displayShape(shape.name);
    modal.style.display = 'flex';
}

function handleFormSubmit(event) {
    event.preventDefault();
    const form = event.target;
    const feedbackEl = document.getElementById('feedback');
    const shapeName = activeShape.name;
    const calc = shapeCalculations[shapeName];
    let isCorrect = true;
    const userAnswerArea = parseFloat(form.area.value);
    const userAnswerPerimeter = parseFloat(form.perimeter.value);
    const userAnswerVolume = parseFloat(form.volume.value);
    if (calc.volume) {
        const side = activeShape.getData('side');
        const radius = activeShape.getData('radius');
        let correctSurfaceArea, correctVolume;
        if (shapeName === 'cube') {
            const correctFaceArea = calc.faceArea(side);
            correctSurfaceArea = calc.surfaceArea(side);
            correctVolume = calc.volume(side);
            if (Math.abs(userAnswerArea - correctFaceArea) >= 0.1) isCorrect = false;
        } else if (shapeName === 'sphere') {
            correctSurfaceArea = calc.surfaceArea(radius);
            correctVolume = calc.volume(radius);
        }
        if (Math.abs(userAnswerPerimeter - correctSurfaceArea) >= 0.1) isCorrect = false;
        if (Math.abs(userAnswerVolume - correctVolume) >= 0.1) isCorrect = false;
    } else {
        let correctAnswerArea, correctAnswerPerimeter;
        if (shapeName === 'square') {
            correctAnswerArea = calc.area(activeShape.getData('side'));
            correctAnswerPerimeter = calc.perimeter(activeShape.getData('side'));
        } else if (shapeName === 'circle') {
            correctAnswerArea = calc.area(activeShape.getData('radius'));
            correctAnswerPerimeter = calc.perimeter(activeShape.getData('radius'));
        } else if (shapeName === 'triangle') {
            correctAnswerArea = calc.area(activeShape.getData());
            correctAnswerPerimeter = calc.perimeter(activeShape.getData());
        }
        if (Math.abs(userAnswerArea - correctAnswerArea) >= 0.1) isCorrect = false;
        if (Math.abs(userAnswerPerimeter - correctAnswerPerimeter) >= 0.1) isCorrect = false;
    }
    if (isCorrect) {
        feedbackEl.textContent = 'Correct!';
        feedbackEl.style.color = '#0f0';
        score += 500;
        scoreText.setText('Score: ' + score);
        setTimeout(() => {
            activeShape.disableBody(true, true);
            if (shapesGroup.countActive(true) === 0) {
                currentLevelIndex++;
                loadLevel(game, currentLevelIndex);
            }
            closeModal();
            feedbackEl.textContent = '';
            form.reset();
        }, 1000);
    } else {
        feedbackEl.textContent = 'Incorrect. Try again.';
        feedbackEl.style.color = '#f00';
    }
}

function closeModal() {
    const modal = document.getElementById('challenge-modal');
    modal.style.display = 'none';
    ShapeRenderer.clearScene();
    game.physics.world.resume();
    player.body.enable = true;
    activeShape = null;
}

function setupModal() {
    const modal = document.getElementById('challenge-modal');
    const form = document.getElementById('challenge-form');
    form.addEventListener('submit', handleFormSubmit);
    ShapeRenderer.init();
}

function createPlayerTexture(scene) {
    const playerGraphics = scene.make.graphics();
    playerGraphics.fillStyle(0xff00ff, 1);
    playerGraphics.fillRect(0, 0, 32, 48);
    playerGraphics.generateTexture('player', 32, 48);
    playerGraphics.destroy();
}

function createCollectibleTextures(scene) {
    const graphics = scene.make.graphics();
    graphics.fillStyle(0x00ffff, 1); // Cyan color
    graphics.fillRect(8, 0, 16, 32);
    graphics.fillStyle(0x008888, 1);
    graphics.fillRect(12, 4, 8, 24);
    graphics.generateTexture('datachip', 32, 32);
    graphics.destroy();
}

function createShapeTextures(scene) {
    const graphics = scene.make.graphics();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(0, 0, 32, 32);
    graphics.generateTexture('square', 32, 32);
    graphics.clear();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillCircle(16, 16, 16);
    graphics.generateTexture('circle', 32, 32);
    graphics.clear();
    graphics.fillStyle(0x00ff00, 1);
    graphics.beginPath();
    graphics.moveTo(16, 0);
    graphics.lineTo(32, 32);
    graphics.lineTo(0, 32);
    graphics.closePath();
    graphics.fillPath();
    graphics.generateTexture('triangle', 32, 32);
    graphics.clear();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillRect(0, 0, 32, 32);
    graphics.lineStyle(3, 0x00aa00);
    graphics.strokeRect(0, 0, 32, 32);
    graphics.generateTexture('cube', 32, 32);
    graphics.clear();
    graphics.fillStyle(0x00ff00, 1);
    graphics.fillCircle(16, 16, 16);
    graphics.generateTexture('sphere', 32, 32);
    graphics.destroy();
}

const phaserGame = new Phaser.Game(config);
