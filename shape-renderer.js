const ShapeRenderer = (function() {
    let scene, camera, renderer, mesh;
    let shapeView;
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    function init() {
        shapeView = document.getElementById('shape-view');
        if (!shapeView) {
            console.error("shape-view element not found!");
            return;
        }

        scene = new THREE.Scene();
        scene.background = new THREE.Color(0x000000);

        camera = new THREE.PerspectiveCamera(75, shapeView.clientWidth / shapeView.clientHeight, 0.1, 1000);
        camera.position.z = 4;

        renderer = new THREE.WebGLRenderer({ antialias: true });
        renderer.setSize(shapeView.clientWidth, shapeView.clientHeight);
        shapeView.appendChild(renderer.domElement);

        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        scene.add(ambientLight);
        const pointLight = new THREE.PointLight(0xffffff, 0.8);
        pointLight.position.set(5, 5, 5);
        scene.add(pointLight);

        addControls();
        animate();
    }

    function animate() {
        requestAnimationFrame(animate);
        if (renderer && scene && camera) {
            renderer.render(scene, camera);
        }
    }

    function addControls() {
        shapeView.addEventListener('mousedown', e => {
            isDragging = true;
        });
        shapeView.addEventListener('mouseup', e => {
            isDragging = false;
        });
        shapeView.addEventListener('mouseout', e => {
            isDragging = false;
        });
        shapeView.addEventListener('mousemove', e => {
            const deltaMove = {
                x: e.offsetX - previousMousePosition.x,
                y: e.offsetY - previousMousePosition.y
            };

            if (isDragging && mesh) {
                const deltaRotationQuaternion = new THREE.Quaternion()
                    .setFromEuler(new THREE.Euler(
                        (deltaMove.y * Math.PI / 180),
                        (deltaMove.x * Math.PI / 180),
                        0,
                        'XYZ'
                    ));

                mesh.quaternion.multiplyQuaternions(deltaRotationQuaternion, mesh.quaternion);
            }

            previousMousePosition = {
                x: e.offsetX,
                y: e.offsetY
            };
        });
    }

    function displayShape(shapeName) {
        if (mesh) {
            scene.remove(mesh);
        }

        let geometry;
        const material = new THREE.MeshStandardMaterial({ color: 0x00ff00, roughness: 0.5, metalness: 0.1 });

        switch (shapeName) {
            case 'cube':
                geometry = new THREE.BoxGeometry(2, 2, 2);
                break;
            case 'sphere':
                geometry = new THREE.SphereGeometry(1.5, 32, 32);
                break;
            default:
                // For 2D shapes, don't show a 3D model for now.
                clearScene();
                return;
        }

        mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
    }

    function clearScene() {
        if(mesh) {
            scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
            mesh = null;
        }
        // Also clear the renderer
        if(renderer) {
           renderer.render(scene, camera);
        }
    }

    return {
        init: init,
        displayShape: displayShape,
        clearScene: clearScene
    };
})();
