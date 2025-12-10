import * as THREE from 'three';

export class ProjectileManager {
    scene: THREE.Scene;
    projectiles: { mesh: THREE.Mesh, velocity: THREE.Vector3, life: number }[] = [];
    projectileGeometry: THREE.CylinderGeometry;
    projectileMaterial: THREE.MeshBasicMaterial;
    raycaster: THREE.Raycaster;
    
    // Decal material
    decalGeometry: THREE.PlaneGeometry;
    decalMaterial: THREE.MeshBasicMaterial;
    
    constructor(scene: THREE.Scene) {
        this.scene = scene;
        // Make it look like a laser bolt: thin cylinder, rotated to face direction
        this.projectileGeometry = new THREE.CylinderGeometry(0.02, 0.02, 0.4, 8);
        this.projectileGeometry.rotateX(-Math.PI / 2); // Point forward
        
        this.projectileMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00ffff, // Cyan laser
            blending: THREE.AdditiveBlending,
            transparent: true,
            opacity: 0.8
        });
        
        this.raycaster = new THREE.Raycaster();
        
        this.decalGeometry = new THREE.PlaneGeometry(0.2, 0.2);
        this.decalMaterial = new THREE.MeshBasicMaterial({ 
            color: 0x00ffff, // Cyan impact
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.8,
            polygonOffset: true,
            polygonOffsetFactor: -1
        });
    }

    shoot(origin: THREE.Vector3, direction: THREE.Vector3) {
        const mesh = new THREE.Mesh(this.projectileGeometry, this.projectileMaterial);
        mesh.position.copy(origin);
        
        // Offset slightly forward so it doesn't clip camera/player
        mesh.position.add(direction.clone().multiplyScalar(0.5));
        
        // Align mesh to direction
        mesh.lookAt(mesh.position.clone().add(direction));
        
        const speed = 60.0; // Very fast
        const velocity = direction.clone().multiplyScalar(speed);
        
        this.scene.add(mesh);
        this.projectiles.push({ mesh, velocity, life: 2.0 }); 
    }

    update(delta: number, collidables: THREE.Object3D[]) {
        for (let i = this.projectiles.length - 1; i >= 0; i--) {
            const p = this.projectiles[i];
            const oldPos = p.mesh.position.clone();
            const moveStep = p.velocity.clone().multiplyScalar(delta);
            const nextPos = oldPos.clone().add(moveStep);
            
            // Raycast between old position and new position to check for hits
            const direction = moveStep.clone().normalize();
            const distance = moveStep.length();
            
            this.raycaster.ray.origin.copy(oldPos);
            this.raycaster.ray.direction.copy(direction);
            this.raycaster.far = distance;
            
            const intersections = this.raycaster.intersectObjects(collidables, true);
            
            if (intersections.length > 0) {
                // Hit!
                const hit = intersections[0];
                this.createSplash(hit.point, hit.face?.normal || new THREE.Vector3(0,1,0));
                
                // Destroy projectile
                this.scene.remove(p.mesh);
                this.projectiles.splice(i, 1);
                continue;
            }
            
            p.life -= delta;
            if (p.life <= 0) {
                this.scene.remove(p.mesh);
                this.projectiles.splice(i, 1);
                continue;
            }
            
            p.mesh.position.copy(nextPos);
        }
    }

    private createSplash(position: THREE.Vector3, normal: THREE.Vector3) {
        const decal = new THREE.Mesh(this.decalGeometry, this.decalMaterial);
        decal.position.copy(position);
        
        const target = position.clone().add(normal);
        decal.lookAt(target);
        decal.position.add(normal.clone().multiplyScalar(0.02));
        
        this.scene.add(decal);
        
        // Fade out decal logic could be added here later
    }
}
