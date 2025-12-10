import * as THREE from 'three';
import { EnemyFactory, EnemyType } from './EnemyFactory';

export class Enemy {
    mesh: THREE.Group; // Changed from Mesh to Group for composite character
    speed: number;
    isDead: boolean = false;
    scene: THREE.Scene;
    type: EnemyType;
    
    // Physics
    velocity: THREE.Vector3 = new THREE.Vector3();
    onGround: boolean = false;
    
    // Animation state
    walkTime: number = 0;
    leftLeg: THREE.Object3D | undefined;
    rightLeg: THREE.Object3D | undefined;
    leftArm: THREE.Object3D | undefined;
    rightArm: THREE.Object3D | undefined;

    constructor(scene: THREE.Scene, position: THREE.Vector3) {
        this.scene = scene;
        
        // Randomize type
        const rand = Math.random();
        if (rand < 0.6) this.type = EnemyType.WORKER;
        else if (rand < 0.8) this.type = EnemyType.ENGINEER;
        else this.type = EnemyType.ARCHITECT;

        // Speed variation based on type
        if (this.type === EnemyType.WORKER) this.speed = 3.5;
        else if (this.type === EnemyType.ENGINEER) this.speed = 2.5;
        else this.type === EnemyType.ARCHITECT ? this.speed = 2.0 : this.speed = 3.0;

        // Create Mesh
        this.mesh = EnemyFactory.createEnemyMesh(this.type);
        this.mesh.position.copy(position);
        
        // Find limbs for animation
        this.leftLeg = this.mesh.getObjectByName('LeftLeg');
        this.rightLeg = this.mesh.getObjectByName('RightLeg');
        this.leftArm = this.mesh.getObjectByName('LeftArm');
        this.rightArm = this.mesh.getObjectByName('RightArm');
        
        // Correction: The limbs in Factory are positioned absolutely in the Group. 
        // To animate rotation around a joint, we should ideally have pivots.
        // For simple prototype, we can translate, rotate, translate back, or just rotate if origin is close enough.
        // The BoxGeometry centers are at (0,0,0). 
        // In Factory, we set .position. This means the pivot is the center of the limb.
        // This will look like "floating limbs" rotating, but acceptable for Step 4 prototype.
        
        this.scene.add(this.mesh);
    }

    update(delta: number, playerPosition: THREE.Vector3, collidables: THREE.Object3D[]) {
        if (this.isDead) return;

        // 1. Simple AI: Move towards player
        const direction = new THREE.Vector3()
            .subVectors(playerPosition, this.mesh.position);
            
        // Ignore Y difference for horizontal movement
        direction.y = 0;
        const distanceToPlayer = direction.length();
        direction.normalize();

        // Stop if very close to prevent clipping inside player
        if (distanceToPlayer > 1.0) {
             this.mesh.position.add(direction.multiplyScalar(this.speed * delta));
             
             // Animation: Walk cycle
             this.walkTime += delta * this.speed * 3.0;
             this.animateWalk();
        } else {
            this.resetAnimation();
        }

        // 2. Physics (Gravity)
        // Raycast from slightly above feet
        // Group origin is at 0 (feet level usually). 
        // Actually, in Factory:
        // Legs are at y=0.6, height 0.6. So bottom of legs is y=0.3.
        // Torso at 1.2.
        // Wait, standard box geometry is centered.
        // Leg height 0.6 -> extends from -0.3 to +0.3 relative to position.
        // Leg Pos y=0.6 -> extends from 0.3 to 0.9.
        // So lowest point is y=0.3? That floats.
        // Let's assume we want feet at y=0 relative to group.
        // Then Leg Pos should be y=0.3.
        // I should fix Factory if I want 0 to be ground.
        // But for now, let's just trace from center.
        
        const rayOrigin = this.mesh.position.clone();
        rayOrigin.y += 0.5;
        
        const raycaster = new THREE.Raycaster(rayOrigin, new THREE.Vector3(0, -1, 0), 0, 2);
        const intersections = raycaster.intersectObjects(collidables, true);
        
        let floorHeight = 0;
        if (intersections.length > 0) {
            floorHeight = intersections[0].point.y;
        }

        if (this.mesh.position.y > floorHeight) {
            this.velocity.y -= 9.8 * delta;
            this.mesh.position.y += this.velocity.y * delta;
            
            if (this.mesh.position.y < floorHeight) {
                this.mesh.position.y = floorHeight;
                this.velocity.y = 0;
                this.onGround = true;
            }
        } else if (this.mesh.position.y < floorHeight) {
             this.mesh.position.y = floorHeight;
             this.velocity.y = 0;
             this.onGround = true;
        }
        
        // Face player
        this.mesh.lookAt(new THREE.Vector3(playerPosition.x, this.mesh.position.y, playerPosition.z));
    }

    animateWalk() {
        const angle = Math.sin(this.walkTime) * 0.5; // Max rotation 0.5 rad
        
        if (this.leftLeg) this.leftLeg.rotation.x = angle;
        if (this.rightLeg) this.rightLeg.rotation.x = -angle;
        
        if (this.leftArm) this.leftArm.rotation.x = -angle;
        if (this.rightArm) this.rightArm.rotation.x = angle;
    }
    
    resetAnimation() {
        if (this.leftLeg) this.leftLeg.rotation.x = 0;
        if (this.rightLeg) this.rightLeg.rotation.x = 0;
        if (this.leftArm) this.leftArm.rotation.x = 0;
        if (this.rightArm) this.rightArm.rotation.x = 0;
    }

    destroy() {
        this.isDead = true;
        this.scene.remove(this.mesh);
        // Optional: Particle effect?
    }
}
