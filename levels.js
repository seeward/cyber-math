function generateMap(width, height, innerWallCallback) {
    const level = [];
    for (let y = 0; y < height; y++) {
        const row = [];
        for (let x = 0; x < width; x++) {
            if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
                row.push(2); // Wall tile index
            } else {
                row.push(38); // Floor tile index
            }
        }
        level.push(row);
    }
    if (innerWallCallback) {
        innerWallCallback(level);
    }
    return level;
}

const levels = [
    {
        // Level 1 - Simple Room
        tilemap: generateMap(50, 38, (level) => {
            level[10][10] = 1;
            level[10][11] = 2;
            level[10][12] = 3;
            level[20][20] = 10;
            level[20][21] = 11;
            level[20][22] = 12;
        }),
        shapes: [
            { x: 200, y: 200, type: 'square', data: { side: 32 } },
            { x: 300, y: 300, type: 'circle', data: { radius: 16 } },
            { x: 500, y: 200, type: 'cube', data: { side: 2 } },
            { x: 600, y: 300, type: 'sphere', data: { radius: 1.5 } }
        ],
        playerStart: { x: 100, y: 100 },
        collectibles: [
            { x: 150, y: 350 },
            { x: 700, y: 150 }
        ]
    },
    {
        // Level 2 - A simple maze
        tilemap: generateMap(50, 38, (level) => {
            for(let i = 5; i < 45; i++) {
                level[10][i] = 1;
                level[28][i] = 1;
            }
            for(let i = 10; i < 28; i++) {
                level[i][5] = 2;
                level[i][44] = 2;
            }
        }),
        shapes: [
            // I will add more complex shapes here later, once their calculations are added.
            { x: 150, y: 150, type: 'cube', data: { side: 3 } },
            { x: 700, y: 500, type: 'sphere', data: { radius: 2 } }
        ],
        playerStart: { x: 50, y: 50 },
        collectibles: [
            { x: 200, y: 400 },
            { x: 600, y: 100 }
        ]
    }
];
