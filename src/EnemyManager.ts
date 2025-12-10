import * as THREE from 'three';
import { Enemy } from './Enemy';
import { GameState } from './GameState';

export class EnemyManager {
    scene: THREE.Scene;
    enemies: Enemy[] = [];
    spawnPoints: THREE.Vector3[] = [];
    maxEnemies: number = 8; // Increased limit
    spawnTimer: number = 0;
    spawnInterval: number = 2.0; // Faster spawns
    gameState: GameState;

    constructor(scene: THREE.Scene, gameState: GameState) {
        this.scene = scene;
        this.gameState = gameState;
        
        this.spawnPoints = [
            new THREE.Vector3(5, 1, 5),
            new THREE.Vector3(-5, 1, 5),
            new THREE.Vector3(5, 1, -5),
            new THREE.Vector3(-5, 1, -5),
            new THREE.Vector3(10, 1, 0),
            new THREE.Vector3(0, 1, 10)
        ];
    }

    update(delta: number, playerPosition: THREE.Vector3, collidables: THREE.Object3D[]) {
        if (!this.gameState.isPlaying) return;

        // Spawning Logic
        this.spawnTimer += delta;
        if (this.spawnTimer > this.spawnInterval && this.enemies.length < this.maxEnemies) {
            this.spawnEnemy();
            this.spawnTimer = 0;
        }

        // Update Enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(delta, playerPosition, collidables);
            
            // Check collision with player (Damage)
            const dist = enemy.mesh.position.distanceTo(playerPosition);
            if (dist < 1.0) {
                this.gameState.takeDamage(10 * delta); 
            }

            if (enemy.isDead) {
                this.enemies.splice(i, 1);
            }
        }
    }

    spawnEnemy() {
        if (this.spawnPoints.length === 0) return;
        
        const randomIndex = Math.floor(Math.random() * this.spawnPoints.length);
        const spawnPos = this.spawnPoints[randomIndex];
        
        const enemy = new Enemy(this.scene, spawnPos);
        this.enemies.push(enemy);
    }

    checkCollisions(projectiles: { mesh: THREE.Mesh, velocity: THREE.Vector3, life: number }[]) {
        // IMPROVED COLLISION DETECTION
        // Use simpler Sphere-to-Cylinder-ish check (Distance to center axis)
        
        const hitRadius = 0.8; // Generous hit radius around enemy center
        const enemyHeight = 1.8;
        
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            
            // Enemy center is roughly position + (0, height/2, 0)
            const enemyCenter = enemy.mesh.position.clone().add(new THREE.Vector3(0, enemyHeight / 2, 0));

            for (let j = projectiles.length - 1; j >= 0; j--) {
                const projectile = projectiles[j];
                
                // 1. Simple distance check to center
                // This creates a spherical hitbox around the enemy chest
                const dist = projectile.mesh.position.distanceTo(enemyCenter);
                
                if (dist < hitRadius) {
                    // Hit!
                    enemy.destroy();
                    this.gameState.addScore(10);
                    
                    // Remove projectile
                    this.scene.remove(projectile.mesh);
                    projectiles.splice(j, 1);
                    
                    break;
                }
            }
        }
    }
    
    reset() {
        for (const enemy of this.enemies) {
            enemy.destroy();
        }
        this.enemies = [];
        this.spawnTimer = 0;
    }
}
