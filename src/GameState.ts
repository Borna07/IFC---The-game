export class GameState {
    score: number = 0;
    health: number = 100;
    isPlaying: boolean = false;
    isGameOver: boolean = false;

    // UI Elements
    scoreElement: HTMLElement;
    healthElement: HTMLElement;
    menuElement: HTMLElement;
    hudElement: HTMLElement;
    gameOverElement: HTMLElement;
    finalScoreElement: HTMLElement;

    onStartGame: () => void;
    onRestartGame: () => void;

    constructor(onStartGame: () => void, onRestartGame: () => void) {
        this.onStartGame = onStartGame;
        this.onRestartGame = onRestartGame;

        this.scoreElement = document.getElementById('score') as HTMLElement;
        this.healthElement = document.getElementById('health') as HTMLElement;
        this.menuElement = document.getElementById('menu') as HTMLElement;
        this.hudElement = document.getElementById('hud') as HTMLElement;
        this.gameOverElement = document.getElementById('game-over') as HTMLElement;
        this.finalScoreElement = document.getElementById('final-score') as HTMLElement;

        this.initListeners();
        this.showMenu();
    }

    private initListeners() {
        const startBtn = document.getElementById('start-btn');
        if (startBtn) {
            startBtn.addEventListener('click', () => {
                this.startGame();
            });
        }

        const restartBtn = document.getElementById('restart-btn');
        if (restartBtn) {
            restartBtn.addEventListener('click', () => {
                this.restartGame();
            });
        }
    }

    startGame() {
        this.isPlaying = true;
        this.isGameOver = false;
        this.score = 0;
        this.health = 100;
        
        this.updateUI();
        this.showHUD();
        this.onStartGame();
    }

    restartGame() {
        this.startGame();
        this.onRestartGame();
    }

    takeDamage(amount: number) {
        if (!this.isPlaying || this.isGameOver) return;

        this.health -= amount;
        if (this.health <= 0) {
            this.health = 0;
            this.gameOver();
        }
        this.updateUI();
    }

    addScore(amount: number) {
        if (!this.isPlaying || this.isGameOver) return;
        
        this.score += amount;
        this.updateUI();
    }

    gameOver() {
        this.isPlaying = false;
        this.isGameOver = true;
        this.showGameOver();
    }

    updateUI() {
        if (this.scoreElement) this.scoreElement.innerText = `Score: ${this.score}`;
        if (this.healthElement) this.healthElement.innerText = `Health: ${this.health}`;
    }

    showMenu() {
        if (this.menuElement) this.menuElement.style.display = 'flex';
        if (this.hudElement) this.hudElement.style.display = 'none';
        if (this.gameOverElement) this.gameOverElement.style.display = 'none';
        
        // Ensure mouse is unlocked
        document.exitPointerLock();
    }

    showHUD() {
        if (this.menuElement) this.menuElement.style.display = 'none';
        if (this.hudElement) this.hudElement.style.display = 'block';
        if (this.gameOverElement) this.gameOverElement.style.display = 'none';
    }

    showGameOver() {
        if (this.menuElement) this.menuElement.style.display = 'none';
        if (this.hudElement) this.hudElement.style.display = 'none';
        if (this.gameOverElement) this.gameOverElement.style.display = 'flex';
        
        if (this.finalScoreElement) this.finalScoreElement.innerText = `Final Score: ${this.score}`;
        
        document.exitPointerLock();
    }
}

