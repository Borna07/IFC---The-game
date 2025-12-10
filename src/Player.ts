import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls';

export class Player {
    camera: THREE.Camera;
    controls: PointerLockControls;
    velocity: THREE.Vector3;
    direction: THREE.Vector3;
    moveForward: boolean;
    moveBackward: boolean;
    moveLeft: boolean;
    moveRight: boolean;
    canJump: boolean;
    
    // Physics parameters
    mass: number = 60; // Slightly lighter feels snappier
    speed: number = 8.0; 
    jumpHeight: number = 8.0;
    gravity: number = 20.0;
    
    // Raycasting for floor and wall detection
    raycasterDown: THREE.Raycaster;
    raycasterForward: THREE.Raycaster;
    playerHeight: number = 1.6;
    playerRadius: number = 0.3; // Approx radius of player cylinder

    constructor(camera: THREE.Camera, domElement: HTMLElement) {
        this.camera = camera;
        this.controls = new PointerLockControls(camera, domElement);
        
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.canJump = false;
        
        this.raycasterDown = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, -1, 0), 0, 2);
        this.raycasterForward = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), 0, 1);

        this.initInputListeners();
    }

    private initInputListeners() {
        document.addEventListener('keydown', (event) => this.onKeyDown(event));
        document.addEventListener('keyup', (event) => this.onKeyUp(event));
    }

    private onKeyDown(event: KeyboardEvent) {
        switch (event.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.moveForward = true;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.moveLeft = true;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.moveBackward = true;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.moveRight = true;
                break;
            case 'Space':
                if (this.canJump) {
                    this.velocity.y = this.jumpHeight;
                    this.canJump = false;
                }
                break;
        }
    }

    private onKeyUp(event: KeyboardEvent) {
        switch (event.code) {
            case 'ArrowUp':
            case 'KeyW':
                this.moveForward = false;
                break;
            case 'ArrowLeft':
            case 'KeyA':
                this.moveLeft = false;
                break;
            case 'ArrowDown':
            case 'KeyS':
                this.moveBackward = false;
                break;
            case 'ArrowRight':
            case 'KeyD':
                this.moveRight = false;
                break;
        }
    }

    // Helper to check horizontal collisions
    private checkHorizontalCollision(deltaMove: THREE.Vector3, collidables: THREE.Object3D[]): THREE.Vector3 {
        // We will cast rays in the direction of movement
        // If we hit something very close, we zero out that component of movement
        
        const position = this.camera.position.clone();
        // Lower the raycast origin slightly to body level (not eye level)
        position.y -= this.playerHeight / 2;
        
        const direction = deltaMove.clone().normalize();
        const distance = deltaMove.length();
        
        // Simple 8-direction check or just movement direction check?
        // Movement direction check is usually enough for simple FPS.
        // We need to check if moving to 'position + deltaMove' hits anything.
        
        if (distance < 0.001) return deltaMove;

        this.raycasterForward.ray.origin.copy(position);
        this.raycasterForward.ray.direction.copy(direction);
        this.raycasterForward.far = distance + this.playerRadius; // Look ahead by radius

        const intersections = this.raycasterForward.intersectObjects(collidables, true);
        
        if (intersections.length > 0) {
            // Collision detected
             return new THREE.Vector3(0, 0, 0); // Stop completely (simple) or slide (complex)
             // For better sliding: remove velocity component parallel to normal?
             // For now, let's just stop movement to prevent going through walls.
        }
        
        return deltaMove;
    }

    update(delta: number, collidables: THREE.Object3D[]) {
        if (!this.controls.isLocked) return;

        // 1. GRAVITY & JUMPING
        this.velocity.y -= this.gravity * delta;
        
        // 2. MOVEMENT INPUT
        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();

        const moveSpeed = this.speed * delta;
        // const currentSpeedX = this.velocity.x * delta;
        // const currentSpeedZ = this.velocity.z * delta; // Not using inertia for horizontal movement as much for sharper control
        
        // Calculate intended movement vector relative to camera look direction
        const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
        forward.y = 0;
        forward.normalize();
        
        const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
        right.y = 0;
        right.normalize();

        const intendedMove = new THREE.Vector3();
        if (this.moveForward) intendedMove.add(forward.multiplyScalar(moveSpeed));
        if (this.moveBackward) intendedMove.add(forward.multiplyScalar(-moveSpeed));
        if (this.moveLeft) intendedMove.add(right.multiplyScalar(-moveSpeed));
        if (this.moveRight) intendedMove.add(right.multiplyScalar(moveSpeed));

        // 3. HORIZONTAL COLLISION (Simple discrete check)
        // Check if intended move hits wall
        // We run 4 checks around player to prevent clipping?
        // Or just checking center ray is often not enough (corners).
        // Let's stick to center ray in movement direction for now, it's a prototype.
        
        if (intendedMove.length() > 0) {
             const safeMove = this.checkHorizontalCollision(intendedMove, collidables);
             this.camera.position.add(safeMove);
        } else {
             // If we're not moving with keys, we should still check if we're inside a wall (e.g. pushed by floor snapping)
        }

        // 4. VERTICAL COLLISION (FLOOR)
        // Correct origin: Camera position is eye level.
        this.raycasterDown.ray.origin.copy(this.camera.position);

        // Raycast down from player center
        const intersections = this.raycasterDown.intersectObjects(collidables, true);
        const onObject = intersections.length > 0;
        
        if (onObject) {
            const hit = intersections[0];
            const distanceToFloor = hit.distance;
            
            // If we are falling and close to ground
            // Increased threshold slightly to prevent "stuck in floor" issues
            if (this.velocity.y <= 0 && distanceToFloor <= this.playerHeight + 0.1) {
                // Snap to floor
                this.velocity.y = 0;
                this.canJump = true;
                
                // Hard snap prevents jitter
                this.camera.position.y = hit.point.y + this.playerHeight;
            } else if (distanceToFloor < this.playerHeight && this.velocity.y > 0) {
                 // Jumping up, ignore floor
            }
        }
        
        // Apply vertical velocity
        this.camera.position.y += this.velocity.y * delta;

        // Hard floor fallback
        if (this.camera.position.y < this.playerHeight) {
            this.velocity.y = 0;
            this.camera.position.y = this.playerHeight;
            this.canJump = true;
        }
    }
}
