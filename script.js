// Game Variables
let score = 0;
let combo = 0;
let level = 1;
let timeLeft = 3.0;
let gameActive = false;
let timerInterval = null;
let currentTargetColor = '';
let highScore = 0;
let leaderboard = [];

// Color mappings
const colors = [
    { name: 'RED', value: 'red', rgb: 'linear-gradient(135deg, #ff6b6b, #ee5a24)' },
    { name: 'GREEN', value: 'green', rgb: 'linear-gradient(135deg, #a8e6cf, #3b8d6e)' },
    { name: 'BLUE', value: 'blue', rgb: 'linear-gradient(135deg, #4ecdc4, #1a535c)' },
    { name: 'YELLOW', value: 'yellow', rgb: 'linear-gradient(135deg, #ffe66d, #f7b05e)' },
    { name: 'PURPLE', value: 'purple', rgb: 'linear-gradient(135deg, #c0392b, #8e44ad)' },
    { name: 'ORANGE', value: 'orange', rgb: 'linear-gradient(135deg, #ff9ff3, #f368e0)' }
];

// DOM Elements
const scoreDisplay = document.getElementById('score');
const comboDisplay = document.getElementById('combo');
const levelDisplay = document.getElementById('level');
const highScoreDisplay = document.getElementById('highScore');
const timerFill = document.getElementById('timerFill');
const timerValue = document.getElementById('timerValue');
const targetColorDiv = document.getElementById('targetColor');
const targetNameSpan = document.getElementById('targetName');
const colorsGrid = document.getElementById('colorsGrid');
const startBtn = document.getElementById('startBtn');
const resetBtn = document.getElementById('resetBtn');
const clearScoresBtn = document.getElementById('clearScores');

// Load saved data
function loadData() {
    const savedHighScore = localStorage.getItem('colorCascadeHighScore');
    if (savedHighScore) {
        highScore = parseInt(savedHighScore);
        highScoreDisplay.textContent = highScore;
    }
    
    const savedLeaderboard = localStorage.getItem('colorCascadeLeaderboard');
    if (savedLeaderboard) {
        leaderboard = JSON.parse(savedLeaderboard);
        displayLeaderboard();
    }
}

// Save high score
function saveHighScore() {
    if (score > highScore) {
        highScore = score;
        highScoreDisplay.textContent = highScore;
        localStorage.setItem('colorCascadeHighScore', highScore);
    }
}

// Save to leaderboard
function saveToLeaderboard(playerName) {
    const existingIndex = leaderboard.findIndex(entry => entry.name === playerName);
    if (existingIndex !== -1) {
        if (score > leaderboard[existingIndex].score) {
            leaderboard[existingIndex] = {
                name: playerName,
                score: score,
                level: level,
                date: new Date().toISOString()
            };
        }
    } else {
        leaderboard.push({
            name: playerName,
            score: score,
            level: level,
            date: new Date().toISOString()
        });
    }
    
    // Sort and keep top 10
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);
    
    localStorage.setItem('colorCascadeLeaderboard', JSON.stringify(leaderboard));
    displayLeaderboard();
}

// Display leaderboard
function displayLeaderboard() {
    const leaderboardList = document.getElementById('leaderboardList');
    
    if (leaderboard.length === 0) {
        leaderboardList.innerHTML = `
            <div class="empty-leaderboard">
                <i class="fas fa-trophy"></i>
                    <p>No scores yet. Play to become a champion!</p>
            </div>
        `;
        return;
    }
    
    leaderboardList.innerHTML = leaderboard.map((entry, index) => {
        let rankClass = '';
        if (index === 0) rankClass = 'rank-1';
        else if (index === 1) rankClass = 'rank-2';
        else if (index === 2) rankClass = 'rank-3';
        
        return `
            <div class="leaderboard-item">
                <div class="leaderboard-rank ${rankClass}">
                    ${index === 0 ? '👑' : index + 1}
                </div>
                <div class="leaderboard-name">${escapeHtml(entry.name)}</div>
                <div class="leaderboard-score">${entry.score}</div>
            </div>
        `;
    }).join('');
}

// Generate color buttons
function generateColorButtons() {
    colorsGrid.innerHTML = colors.map(color => `
        <button class="color-btn color-${color.value}" 
                data-color="${color.value}"
                style="background: ${color.rgb};">
        </button>
    `).join('');
    
    // Add event listeners
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            if (gameActive) {
                checkMatch(btn.dataset.color);
            }
        });
    });
}

// Set random target color
function setRandomTarget() {
    const randomIndex = Math.floor(Math.random() * colors.length);
    currentTargetColor = colors[randomIndex].value;
    targetColorDiv.style.background = colors[randomIndex].rgb;
    targetNameSpan.textContent = colors[randomIndex].name;
    targetNameSpan.style.color = '';
    
    // Add animation
    targetColorDiv.style.animation = 'none';
    setTimeout(() => {
        targetColorDiv.style.animation = 'pulseGlow 2s infinite';
    }, 10);
}

// Check match
function checkMatch(selectedColor) {
    if (!gameActive) return;
    
    if (selectedColor === currentTargetColor) {
        // Correct match
        const points = Math.floor(10 * combo * level);
        score += points;
        combo++;
        
        // Update displays
        scoreDisplay.textContent = score;
        comboDisplay.textContent = combo;
        
        // Level up every 10 correct matches
        if (score >= level * 100) {
            level++;
            levelDisplay.textContent = level;
            addTime(0.5);
            showNotification(`🎉 LEVEL UP! Level ${level} 🎉`, 'success');
            createConfetti();
        }
        
        // Add time bonus
        addTime(0.3);
        
        // Visual feedback
        createParticles('correct');
        showScorePopup(points);
        
        // Set new target
        setRandomTarget();
        
        // Add correct animation to button
        const btn = event.target;
        btn.style.animation = 'correctPulse 0.3s ease';
        setTimeout(() => {
            btn.style.animation = '';
        }, 300);
        
    } else {
        // Wrong match
        combo = 0;
        comboDisplay.textContent = combo;
        
        // Penalty: reduce time
        subtractTime(0.5);
        
        // Visual feedback
        createParticles('wrong');
        showNotification('❌ Wrong color! -0.5 seconds', 'error');
        
        // Add shake animation to target
        targetColorDiv.style.animation = 'wrongShake 0.3s ease';
        setTimeout(() => {
            targetColorDiv.style.animation = 'pulseGlow 2s infinite';
        }, 300);
        
        // Add wrong animation to button
        const btn = event.target;
        btn.style.animation = 'wrongShake 0.3s ease';
        setTimeout(() => {
            btn.style.animation = '';
        }, 300);
    }
    
    // Check for game over
    if (timeLeft <= 0) {
        gameOver();
    }
}

// Add time
function addTime(seconds) {
    timeLeft = Math.min(timeLeft + seconds, 5.0);
    updateTimerDisplay();
}

// Subtract time
function subtractTime(seconds) {
    timeLeft = Math.max(timeLeft - seconds, 0);
    updateTimerDisplay();
    
    if (timeLeft <= 0) {
        gameOver();
    }
}

// Update timer display
function updateTimerDisplay() {
    timerFill.style.width = `${(timeLeft / 5) * 100}%`;
    timerValue.textContent = timeLeft.toFixed(1);
    
    // Change color based on time left
    if (timeLeft < 1.5) {
        timerFill.style.background = 'linear-gradient(90deg, #ff6b6b, #c92a2a)';
        timerValue.style.color = '#ff6b6b';
    } else if (timeLeft < 3) {
        timerFill.style.background = 'linear-gradient(90deg, #ffe66d, #f7b05e)';
        timerValue.style.color = '#ffe66d';
    } else {
        timerFill.style.background = 'linear-gradient(90deg, #4ecdc4, #1a535c)';
        timerValue.style.color = '#ffe66d';
    }
}

// Start timer
function startTimer() {
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        if (gameActive && timeLeft > 0) {
            timeLeft -= 0.1;
            updateTimerDisplay();
            
            if (timeLeft <= 0) {
                gameOver();
            }
        }
    }, 100);
}

// Game over
function gameOver() {
    gameActive = false;
    if (timerInterval) clearInterval(timerInterval);
    
    // Disable color buttons
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.disabled = true;
    });
    
    // Update final stats in modal
    document.getElementById('finalScore').textContent = score;
    document.getElementById('finalLevel').textContent = level;
    document.getElementById('finalCombo').textContent = combo;
    
    // Show game over modal
    const gameOverModal = new bootstrap.Modal(document.getElementById('gameOverModal'));
    gameOverModal.show();
    
    // Save high score
    saveHighScore();
}

// Create particles effect
function createParticles(type) {
    const colors = type === 'correct' ? ['#4ecdc4', '#a8e6cf', '#ffe66d'] : ['#ff6b6b', '#c92a2a'];
    
    for (let i = 0; i < 20; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.innerHTML = type === 'correct' ? '✨' : '💥';
        particle.style.cssText = `
            position: fixed;
            left: ${event.clientX}px;
            top: ${event.clientY}px;
            font-size: ${Math.random() * 20 + 10}px;
            pointer-events: none;
            z-index: 1000;
        `;
        document.body.appendChild(particle);
        
        // Animate particle
        const angle = Math.random() * Math.PI * 2;
        const velocity = Math.random() * 5 + 2;
        let x = 0;
        let y = 0;
        
        const animate = () => {
            x += Math.cos(angle) * velocity;
            y += Math.sin(angle) * velocity - 1;
            particle.style.transform = `translate(${x}px, ${y}px) rotate(${x}deg)`;
            particle.style.opacity = parseFloat(particle.style.opacity || 1) - 0.02;
            
            if (parseFloat(particle.style.opacity) > 0) {
                requestAnimationFrame(animate);
            } else {
                particle.remove();
            }
        };
        
        animate();
    }
}

// Create confetti effect
function createConfetti() {
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.innerHTML = ['🎉', '✨', '⭐', '🌟', '🎊'][Math.floor(Math.random() * 5)];
        confetti.style.cssText = `
            position: fixed;
            left: ${Math.random() * window.innerWidth}px;
            top: -20px;
            font-size: ${Math.random() * 20 + 10}px;
            animation: particleFloat ${Math.random() * 2 + 1}s ease-out forwards;
            pointer-events: none;
            z-index: 1000;
        `;
        document.body.appendChild(confetti);
        
        setTimeout(() => confetti.remove(), 2000);
    }
}

// Show score popup
function showScorePopup(points) {
    const popup = document.createElement('div');
    popup.textContent = `+${points}`;
    popup.style.cssText = `
        position: fixed;
        left: ${event.clientX}px;
        top: ${event.clientY - 30}px;
        color: #ffe66d;
        font-weight: bold;
        font-size: 1.2rem;
        pointer-events: none;
        animation: particleFloat 0.8s ease-out forwards;
        z-index: 1000;
    `;
    document.body.appendChild(popup);
    setTimeout(() => popup.remove(), 800);
}

// Show notification
function showNotification(message, type) {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? 'linear-gradient(135deg, #4ecdc4, #1a535c)' : 'linear-gradient(135deg, #ff6b6b, #c92a2a)'};
        color: white;
        padding: 10px 20px;
        border-radius: 30px;
        font-weight: 600;
        animation: fadeIn 0.3s ease;
        z-index: 1000;
        white-space: nowrap;
    `;
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'fadeOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 2000);
}

// Start game
function startGame() {
    // Reset variables
    score = 0;
    combo = 0;
    level = 1;

    // ---------------------------------------- time limit--------------------------------------
    timeLeft = 50.0;
    gameActive = true;
    
    // Update displays
    scoreDisplay.textContent = score;
    comboDisplay.textContent = combo;
    levelDisplay.textContent = level;
    updateTimerDisplay();
    
    // Enable color buttons
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.disabled = false;
    });
    
    // Set random target
    setRandomTarget();
    
    // Start timer
    startTimer();
    
    // Visual feedback
    showNotification('🎮 Game Started! Match the colors!', 'success');
}

// Reset game
function resetGame() {
    if (timerInterval) clearInterval(timerInterval);
    gameActive = false;
    
    // Reset variables
    score = 0;
    combo = 0;
    level = 1;
    timeLeft = 3.0;
    
    // Update displays
    scoreDisplay.textContent = score;
    comboDisplay.textContent = combo;
    levelDisplay.textContent = level;
    updateTimerDisplay();
    
    // Disable color buttons
    document.querySelectorAll('.color-btn').forEach(btn => {
        btn.disabled = true;
    });
    
    // Reset target display
    targetColorDiv.style.background = '#333';
    targetNameSpan.textContent = '???';
    
    showNotification('Game reset. Press Start to play!', 'info');
}

// Clear leaderboard
function clearLeaderboard() {
    if (confirm('Are you sure you want to clear all scores?')) {
        leaderboard = [];
        localStorage.removeItem('colorCascadeLeaderboard');
        displayLeaderboard();
        showNotification('Leaderboard cleared!', 'info');
    }
}

// Save score from modal
function saveScore() {
    const playerName = document.getElementById('playerName').value.trim();
    if (!playerName) {
        showNotification('Please enter your name!', 'error');
        return;
    }
    
    saveToLeaderboard(playerName);
    
    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('gameOverModal')).hide();
    
    // Reset game
    resetGame();
    
    showNotification(`Score saved! Welcome to the leaderboard, ${playerName}!`, 'success');
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event Listeners
startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);
clearScoresBtn.addEventListener('click', clearLeaderboard);
document.getElementById('saveScoreBtn').addEventListener('click', saveScore);
document.getElementById('playAgainBtn').addEventListener('click', () => {
    bootstrap.Modal.getInstance(document.getElementById('gameOverModal')).hide();
    startGame();
});

// Initialize
function init() {
    generateColorButtons();
    loadData();
    resetGame();
    
    // Add keyboard support
    document.addEventListener('keydown', (e) => {
        if (e.code === 'Space' && !gameActive) {
            e.preventDefault();
            startGame();
        }
    });
}

init();