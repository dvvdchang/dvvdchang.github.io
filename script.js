// 创建飘落的爱心
function createFloatingHearts() {
    const container = document.querySelector('.hearts-container');
    const hearts = ['💕', '💖', '💗', '💓', '💝', '🌸', '🌺', '🌷'];
    
    setInterval(() => {
        const heart = document.createElement('div');
        heart.className = 'floating-heart';
        heart.textContent = hearts[Math.floor(Math.random() * hearts.length)];
        heart.style.left = Math.random() * 100 + '%';
        heart.style.fontSize = (Math.random() * 20 + 15) + 'px';
        heart.style.animationDuration = (Math.random() * 4 + 6) + 's';
        heart.style.animationDelay = Math.random() * 2 + 's';
        container.appendChild(heart);
        
        // 动画结束后移除元素
        setTimeout(() => {
            heart.remove();
        }, 10000);
    }, 800);
}

// 显示爱的弹窗
function showLove() {
    const modal = document.getElementById('loveModal');
    modal.classList.add('active');
    createBurstHearts();
}

// 关闭弹窗
function closeModal() {
    const modal = document.getElementById('loveModal');
    modal.classList.remove('active');
}

// 点击弹窗外部关闭
window.onclick = function(event) {
    const modal = document.getElementById('loveModal');
    if (event.target === modal) {
        modal.classList.remove('active');
    }
}

// 创建爆发爱心效果
function createBurstHearts() {
    const colors = ['#ff6b9d', '#c44569', '#ff9ff3', '#f368e0', '#ff6348'];
    
    for (let i = 0; i < 20; i++) {
        setTimeout(() => {
            const heart = document.createElement('div');
            heart.textContent = '💖';
            heart.style.position = 'fixed';
            heart.style.left = '50%';
            heart.style.top = '50%';
            heart.style.fontSize = '30px';
            heart.style.pointerEvents = 'none';
            heart.style.zIndex = '9999';
            heart.style.transform = 'translate(-50%, -50%)';
            document.body.appendChild(heart);
            
            // 随机方向飞散
            const angle = (Math.PI * 2 * i) / 20;
            const velocity = 150 + Math.random() * 100;
            const tx = Math.cos(angle) * velocity;
            const ty = Math.sin(angle) * velocity;
            
            heart.animate([
                { transform: 'translate(-50%, -50%) scale(0)', opacity: 1 },
                { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(1.5)`, opacity: 0 }
            ], {
                duration: 1000 + Math.random() * 500,
                easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)'
            }).onfinish = () => heart.remove();
        }, i * 50);
    }
}

// 添加闪烁星星效果
function createSparkles() {
    const card = document.querySelector('.card');
    
    setInterval(() => {
        const sparkle = document.createElement('div');
        sparkle.className = 'sparkle';
        sparkle.style.left = Math.random() * 100 + '%';
        sparkle.style.top = Math.random() * 100 + '%';
        sparkle.style.animationDelay = Math.random() * 2 + 's';
        card.appendChild(sparkle);
        
        setTimeout(() => {
            sparkle.remove();
        }, 2000);
    }, 1500);
}

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    createFloatingHearts();
    createSparkles();
    initMusicControl(); // 初始化音乐控制
    
    // 添加打字机效果
    const message = document.querySelector('.message');
    const paragraphs = message.querySelectorAll('p');
    
    paragraphs.forEach((p, index) => {
        const text = p.textContent;
        p.textContent = '';
        p.style.opacity = '0';
        
        setTimeout(() => {
            p.style.opacity = '1';
            p.style.transition = 'opacity 0.5s';
            
            let i = 0;
            const typeWriter = setInterval(() => {
                if (i < text.length) {
                    p.textContent += text.charAt(i);
                    i++;
                } else {
                    clearInterval(typeWriter);
                }
            }, 50);
        }, 500 + index * 800);
    });
});

// 添加键盘快捷键支持
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
        closeModal();
    }
    if (e.key === 'Enter' || e.key === ' ') {
        const modal = document.getElementById('loveModal');
        if (!modal.classList.contains('active')) {
            showLove();
        }
    }
    // M键切换音乐
    if (e.key === 'm' || e.key === 'M') {
        toggleMusic();
    }
});

// ========== 音乐控制功能 ==========

// 音乐状态
let isMusicPlaying = false;
let hasUserInteracted = false;

// 获取DOM元素
const bgMusic = document.getElementById('bgMusic');
const musicControl = document.getElementById('musicControl');

// 初始化音乐控制
function initMusicControl() {
    if (!bgMusic || !musicControl) return;
    
    // 设置初始音量
    bgMusic.volume = 0.5;
    
    // 点击控制按钮切换音乐
    musicControl.addEventListener('click', function(e) {
        e.stopPropagation();
        toggleMusic();
    });
    
    // 监听用户首次交互，尝试自动播放
    document.addEventListener('click', handleFirstInteraction, { once: true });
    document.addEventListener('touchstart', handleFirstInteraction, { once: true });
    
    // 监听音乐播放/暂停事件
    bgMusic.addEventListener('play', function() {
        isMusicPlaying = true;
        musicControl.classList.add('playing');
    });
    
    bgMusic.addEventListener('pause', function() {
        isMusicPlaying = false;
        musicControl.classList.remove('playing');
    });
    
    // 监听音乐加载错误
    bgMusic.addEventListener('error', function() {
        console.log('音乐加载失败，请检查网络连接');
    });
}

// 处理用户首次交互（浏览器自动播放策略）
function handleFirstInteraction() {
    hasUserInteracted = true;
    // 用户首次交互后自动播放音乐
    playMusic();
}

// 切换音乐播放/暂停
function toggleMusic() {
    if (isMusicPlaying) {
        pauseMusic();
    } else {
        playMusic();
    }
}

// 播放音乐
function playMusic() {
    if (!bgMusic) return;
    
    const playPromise = bgMusic.play();
    
    // 处理浏览器自动播放策略
    if (playPromise !== undefined) {
        playPromise
            .then(() => {
                // 播放成功
                isMusicPlaying = true;
                musicControl.classList.add('playing');
            })
            .catch((error) => {
                // 自动播放被阻止，等待用户交互
                console.log('自动播放被阻止，请点击播放按钮');
                isMusicPlaying = false;
                musicControl.classList.remove('playing');
            });
    }
}

// 暂停音乐
function pauseMusic() {
    if (!bgMusic) return;
    bgMusic.pause();
    isMusicPlaying = false;
    musicControl.classList.remove('playing');
}