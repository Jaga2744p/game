const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let cw, ch;
let isPlaying = false;
let score = 0;
let animationId;
let lastTime = 0;

// Screens
const startScreen = document.getElementById('startScreen');
const gameUI = document.getElementById('gameUI');
const winScreen = document.getElementById('winScreen');
const scoreDisplay = document.getElementById('scoreDisplay');
const progressBar = document.getElementById('progressBar');

// Set up gorgeous infinite background elements
function initBackground() {
    const bgContainer = document.getElementById('bgCanvas');
    for (let i = 0; i < 15; i++) {
        const heart = document.createElement('div');
        heart.innerHTML = '❤️';
        heart.className = 'bg-heart';
        heart.style.left = Math.random() * 100 + 'vw';
        heart.style.fontSize = (Math.random() * 2 + 1) + 'rem';
        heart.style.animationDuration = (Math.random() * 10 + 10) + 's';
        heart.style.animationDelay = (Math.random() * 10) + 's';
        heart.style.opacity = Math.random() * 0.3 + 0.1;
        bgContainer.appendChild(heart);
    }
}
initBackground();

// Buttons
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

function resizeCanvas() {
    cw = canvas.width = window.innerWidth;
    ch = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Game Entities
const basket = {
    x: cw / 2,
    y: ch - 120,
    width: 140,
    height: 60,
    targetX: cw / 2,
    draw() {
        ctx.save();
        // Glassmorphism effect on canvas
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(this.x - this.width/2, this.y, this.width, this.height, 30);
        ctx.fill();
        ctx.stroke();
        
        ctx.shadowColor = 'rgba(255, 51, 102, 0.6)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#ff3366';
        ctx.font = '28px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('🧺', this.x, this.y + 40);
        ctx.restore();
    },
    update(deltaTime) {
        // smooth movement towards mouse/touch
        const dx = this.targetX - this.x;
        // Adjust speed based on delta time
        this.x += dx * 0.01 * deltaTime;
        
        if (this.x < this.width/2) this.x = this.width/2;
        if (this.x > cw - this.width/2) this.x = cw - this.width/2;
        this.y = ch - 120;
    }
};

canvas.addEventListener('mousemove', (e) => {
    if (isPlaying) basket.targetX = e.clientX;
});
canvas.addEventListener('touchmove', (e) => {
    if (isPlaying && e.touches.length > 0) {
        basket.targetX = e.touches[0].clientX;
        e.preventDefault();
    }
}, {passive: false});

let items = [];
let particles = [];
let floatingTexts = [];

const itemTypes = [
    { type: 'heart', emoji: '❤️', points: 10, prob: 0.6, speed: 1.5, size: 40 },
    { type: 'flower', emoji: '🌸', points: 5, prob: 0.25, speed: 1.2, size: 35 },
    { type: 'distraction', emoji: '⏰', points: -15, prob: 0.15, speed: 2.2, size: 40 }
];

function spawnItem() {
    if (!isPlaying) return;
    
    let rand = Math.random();
    let cumulativeProb = 0;
    let selectedType = itemTypes[0];
    
    for (let t of itemTypes) {
        cumulativeProb += t.prob;
        if (rand < cumulativeProb) {
            selectedType = t;
            break;
        }
    }
    
    items.push({
        x: Math.random() * (cw - 80) + 40,
        y: -50,
        size: selectedType.size,
        type: selectedType,
        velocity: selectedType.speed + Math.random() * 1.5,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: Math.random() * 0.05 + 0.02
    });
}

function createParticles(x, y, color, emoji) {
    for (let i = 0; i < 8; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 10,
            vy: (Math.random() - 0.5) * 10 - 2,
            life: 1,
            color: color,
            emoji: Math.random() > 0.5 ? emoji : null
        });
    }
}

function createFloatingText(x, y, text, color) {
    floatingTexts.push({
        x: x,
        y: y,
        text: text,
        color: color,
        life: 1,
        vy: -2
    });
}

function updateGame(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const deltaTime = timestamp - lastTime;
    lastTime = timestamp;

    ctx.clearRect(0, 0, cw, ch);
    
    basket.update(deltaTime);
    basket.draw();
    
    // Update and draw floating texts
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let ft = floatingTexts[i];
        ft.y += ft.vy;
        ft.life -= 0.02;
        
        if (ft.life <= 0) {
            floatingTexts.splice(i, 1);
        } else {
            ctx.save();
            ctx.globalAlpha = ft.life;
            ctx.fillStyle = ft.color;
            ctx.font = 'bold 24px Outfit';
            ctx.textAlign = 'center';
            ctx.shadowColor = 'rgba(255,255,255,0.8)';
            ctx.shadowBlur = 5;
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }
    }

    // Update items
    for (let i = items.length - 1; i >= 0; i--) {
        let item = items[i];
        item.y += item.velocity * (deltaTime * 0.1);
        item.wobblePhase += item.wobbleSpeed;
        
        let displayX = item.x + Math.sin(item.wobblePhase) * 15; // horizontal wobble
        
        ctx.save();
        ctx.translate(displayX, item.y);
        ctx.font = `${item.size}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0,0,0,0.2)';
        ctx.shadowBlur = 10;
        ctx.fillText(item.type.emoji, 0, 0);
        ctx.restore();
        
        // Collision detection
        if (item.y + item.size/3 > basket.y && item.y < basket.y + basket.height) {
            if (displayX > basket.x - basket.width/2 && displayX < basket.x + basket.width/2) {
                // Caught!
                score += item.type.points;
                if (score < 0) score = 0;
                if (score > 100) score = 100;
                
                updateScoreUI();
                
                if (item.type.points > 0) {
                    createParticles(displayX, item.y, '#ff3366', '✨');
                    createFloatingText(displayX, item.y - 20, `+${item.type.points}`, '#ff3366');
                } else {
                    createParticles(displayX, item.y, '#666666', '💢');
                    createFloatingText(displayX, item.y - 20, `${item.type.points}`, '#ff0000');
                    
                    // Screen shake effect on bad catch
                    canvas.style.transform = `translate(${(Math.random()-0.5)*10}px, ${(Math.random()-0.5)*10}px)`;
                    setTimeout(() => canvas.style.transform = 'translate(0,0)', 100);
                }
                
                items.splice(i, 1);
                
                if (score >= 100) {
                    winGame();
                }
                continue;
            }
        }
        
        // Remove if off screen
        if (item.y > ch + 50) {
            items.splice(i, 1);
        }
    }
    
    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.2; // gravity
        p.life -= 0.02;
        
        if (p.life <= 0) {
            particles.splice(i, 1);
        } else {
            ctx.save();
            ctx.globalAlpha = p.life;
            if (p.emoji) {
                ctx.font = '15px Arial';
                ctx.fillText(p.emoji, p.x, p.y);
            } else {
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }
    
    if (isPlaying) {
        // Increase spawn rate slightly over time / score based?
        let spawnChance = 0.02 + (score * 0.0002);
        if (Math.random() < spawnChance) spawnItem();
        animationId = requestAnimationFrame(updateGame);
    }
}

function updateScoreUI() {
    let oldVal = parseInt(scoreDisplay.innerText);
    // basic animation for score number
    let intv = setInterval(() => {
        if(oldVal < score) oldVal++;
        else if(oldVal > score) oldVal--;
        else clearInterval(intv);
        scoreDisplay.innerText = oldVal;
    }, 20);
    
    progressBar.style.width = score + '%';
    
    // Pulse animation on score bar
    progressBar.style.opacity = 0.5;
    setTimeout(() => progressBar.style.opacity = 1, 150);
}

function startGame() {
    score = 0;
    items = [];
    particles = [];
    floatingTexts = [];
    isPlaying = true;
    lastTime = 0;
    
    scoreDisplay.innerText = 0;
    progressBar.style.width = '0%';
    
    startScreen.classList.remove('active');
    winScreen.classList.remove('active');
    
    // Add satisfying click effect
    tossHearts(window.innerWidth/2, window.innerHeight/2);
    
    setTimeout(() => {
        startScreen.classList.add('hidden');
        winScreen.classList.add('hidden');
        gameUI.classList.remove('hidden');
        
        // Reset basket to center
        basket.x = cw / 2;
        basket.targetX = cw / 2;
        
        setTimeout(() => gameUI.classList.add('active'), 50);
        
        requestAnimationFrame(updateGame);
    }, 600);
}

function tossHearts(x, y) {
    for(let i=0; i<20; i++) {
        createParticles(x, y, '#ff3366', '💖');
    }
}

function winGame() {
    isPlaying = false;
    
    tossHearts(cw/2, ch/2);
    
    gameUI.classList.remove('active');
    
    setTimeout(() => {
        gameUI.classList.add('hidden');
        winScreen.classList.remove('hidden');
        setTimeout(() => winScreen.classList.add('active'), 50);
    }, 600);
}
