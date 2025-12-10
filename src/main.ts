import * as THREE from 'three';
import { IFCLoader } from 'web-ifc-three/IFCLoader';
import { Player } from './Player';
import { ProjectileManager } from './ProjectileManager';
import { EnemyManager } from './EnemyManager';
import { GameState } from './GameState';
import './style.css';

// Scene setup
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x333333); 

// Camera setup
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
camera.position.set(0, 5, 10);

// Renderer setup
const canvasContainer = document.getElementById('canvas-container');
if (!canvasContainer) {
    throw new Error('Canvas container not found');
}
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
canvasContainer.appendChild(renderer.domElement);

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 0.4); 
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0); 
directionalLight.position.set(50, 50, 50);
directionalLight.castShadow = true;
scene.add(directionalLight);

const directionalLight2 = new THREE.DirectionalLight(0xffeedd, 0.5); 
directionalLight2.position.set(-50, 20, -50);
scene.add(directionalLight2);

// Grid 
const gridHelper = new THREE.GridHelper(50, 50);
gridHelper.position.y = -0.1; 
scene.add(gridHelper);

// Managers
const gameState = new GameState(
    () => startGame(),
    () => restartGame()
);

const player = new Player(camera, document.body);
const projectileManager = new ProjectileManager(scene);
const enemyManager = new EnemyManager(scene, gameState);

// IFC Loader
const ifcLoader = new IFCLoader();
ifcLoader.ifcManager.setWasmPath('wasm/');

const ifcFileLocation = 'models/HG_TWPL_TW_013.ifc';
let ifcModel: THREE.Object3D | null = null;

ifcLoader.load(
    ifcFileLocation,
    (model) => {
        console.log('IFC Model loaded successfully', model);
        ifcModel = model;
        scene.add(model);
    },
    (progress) => {
    },
    (error) => {
        console.error('Error loading IFC:', error);
    }
);

// Input Handling
// We now rely on GameState to handle menu interactions
// But we still need to hook up the click-to-shoot only when playing

// Muzzle Flash Light
const muzzleFlashLight = new THREE.PointLight(0x00ffff, 0, 5); // Start intensity 0
muzzleFlashLight.position.set(0, 0, -1);
camera.add(muzzleFlashLight); // Attach to camera
scene.add(camera); // Ensure camera is in scene for children to render

document.addEventListener('mousedown', (event) => {
    if (gameState.isPlaying && player.controls.isLocked && event.button === 0) {
        // Shoot
        const direction = new THREE.Vector3();
        camera.getWorldDirection(direction);
        projectileManager.shoot(camera.position, direction);
        
        // Flash
        muzzleFlashLight.intensity = 2.0;
        setTimeout(() => { muzzleFlashLight.intensity = 0; }, 50);
    }
});

function startGame() {
    player.controls.lock();
}

function restartGame() {
    // Reset Player Position
    player.velocity.set(0, 0, 0);
    player.camera.position.set(0, 5, 10);
    player.controls.lock(); // Re-lock cursor
    
    // Reset Enemies
    enemyManager.reset();
    
    // Reset Projectiles?
    // ProjectileManager could have a reset, but they despawn anyway.
}

// Animation loop
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    
    const delta = clock.getDelta();
    
    if (gameState.isPlaying) {
        // Collidables: IFC Model only 
        const collidables: THREE.Object3D[] = []; 
        if (ifcModel) {
            collidables.push(ifcModel);
        }

        player.update(delta, collidables);
        projectileManager.update(delta, collidables);
        enemyManager.update(delta, camera.position, collidables);
        enemyManager.checkCollisions(projectileManager.projectiles);
    } else {
        // Game paused/menu: maybe just rotate camera slowly or static?
        // If we want to allow looking around in menu, we'd need different controls.
        // For now, just freeze updates.
    }
    
    renderer.render(scene, camera);
}

animate();

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
