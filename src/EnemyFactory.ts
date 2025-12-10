import * as THREE from 'three';

export enum EnemyType {
    WORKER = 'Worker',
    ARCHITECT = 'Architect',
    ENGINEER = 'Engineer'
}

export class EnemyFactory {
    // Reusable geometries
    static headGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    static bodyGeo = new THREE.BoxGeometry(0.4, 0.6, 0.25);
    static limbGeo = new THREE.BoxGeometry(0.12, 0.6, 0.12);
    static helmetGeo = new THREE.BoxGeometry(0.35, 0.15, 0.35);

    // Reusable materials
    static skinMat = new THREE.MeshLambertMaterial({ color: 0xffccaa }); // Skin tone
    static jeansMat = new THREE.MeshLambertMaterial({ color: 0x2244aa }); // Blue jeans
    
    // Type specific materials
    static workerVestMat = new THREE.MeshLambertMaterial({ color: 0xff6600 }); // Orange vest
    static architectShirtMat = new THREE.MeshLambertMaterial({ color: 0xeeeeee }); // White shirt
    static engineerVestMat = new THREE.MeshLambertMaterial({ color: 0xffff00 }); // Yellow vest
    
    static helmetYellowMat = new THREE.MeshLambertMaterial({ color: 0xffff00 });
    static helmetWhiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff });

    static createEnemyMesh(type: EnemyType): THREE.Group {
        const group = new THREE.Group();

        // 1. HEAD
        const head = new THREE.Mesh(this.headGeo, this.skinMat);
        head.position.y = 1.65;
        head.castShadow = true;
        group.add(head);

        // Helmet
        let helmetMat = this.helmetYellowMat;
        if (type === EnemyType.ARCHITECT) helmetMat = this.helmetWhiteMat;
        
        const helmet = new THREE.Mesh(this.helmetGeo, helmetMat);
        helmet.position.y = 1.85;
        helmet.castShadow = true;
        group.add(helmet);

        // 2. BODY (Torso)
        let torsoMat = this.workerVestMat;
        if (type === EnemyType.ARCHITECT) torsoMat = this.architectShirtMat;
        if (type === EnemyType.ENGINEER) torsoMat = this.engineerVestMat;

        const torso = new THREE.Mesh(this.bodyGeo, torsoMat);
        torso.position.y = 1.2;
        torso.castShadow = true;
        group.add(torso);

        // 3. ARMS
        const leftArm = new THREE.Mesh(this.limbGeo, torsoMat);
        leftArm.position.set(-0.3, 1.2, 0);
        leftArm.castShadow = true;
        leftArm.name = 'LeftArm';
        group.add(leftArm);

        const rightArm = new THREE.Mesh(this.limbGeo, torsoMat);
        rightArm.position.set(0.3, 1.2, 0);
        rightArm.castShadow = true;
        rightArm.name = 'RightArm';
        group.add(rightArm);

        // 4. LEGS
        // Leg height 0.6. Centered geometry. Extends +/- 0.3.
        // We want bottom to be at 0. So center should be at 0.3.
        const leftLeg = new THREE.Mesh(this.limbGeo, this.jeansMat);
        leftLeg.position.set(-0.12, 0.3, 0); // Corrected height
        leftLeg.castShadow = true;
        leftLeg.name = 'LeftLeg';
        group.add(leftLeg);

        const rightLeg = new THREE.Mesh(this.limbGeo, this.jeansMat);
        rightLeg.position.set(0.12, 0.3, 0); // Corrected height
        rightLeg.castShadow = true;
        rightLeg.name = 'RightLeg';
        group.add(rightLeg);

        return group;
    }
}

