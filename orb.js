// Orb Visualization with Audio Reactivity
class EtherealOrb {
  constructor() {
    this.canvas = document.getElementById('orb-canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Audio setup
    this.audioContext = null;
    this.analyser = null;
    this.microphone = null;
    this.dataArray = null;
    this.audioEnabled = false;
    
    // Animation properties
    this.rotation = 0;
    this.baseSize = 200;
    this.currentSize = this.baseSize;
    this.targetSize = this.baseSize;
    this.pulsePhase = 0;
    
    // Settings
    this.rotationSpeed = 0.01;
    this.sensitivity = 1.5;
    this.transparency = 0.8;
    
    this.setupCanvas();
    this.setupControls();
    this.animate();
  }
  
  setupCanvas() {
    const resizeCanvas = () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    };
    
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
  }
  
  setupControls() {
    // Window controls
    document.getElementById('minimize-btn').addEventListener('click', () => {
      window.electron.minimizeWindow();
    });
    
    document.getElementById('maximize-btn').addEventListener('click', () => {
      window.electron.maximizeWindow();
    });
    
    document.getElementById('close-btn').addEventListener('click', () => {
      window.electron.closeWindow();
    });
    
    // Transparency control
    const transparencySlider = document.getElementById('transparency-slider');
    const transparencyValue = document.getElementById('transparency-value');
    
    transparencySlider.addEventListener('input', (e) => {
      const value = e.target.value;
      this.transparency = value / 100;
      transparencyValue.textContent = value + '%';
      document.querySelector('.container').style.opacity = this.transparency;
    });
    
    // Rotation speed control
    const speedSlider = document.getElementById('orb-speed-slider');
    const speedValue = document.getElementById('speed-value');
    
    speedSlider.addEventListener('input', (e) => {
      const value = e.target.value;
      this.rotationSpeed = value / 1000;
      speedValue.textContent = (value / 10).toFixed(1) + 'x';
    });
    
    // Audio sensitivity control
    const sensitivitySlider = document.getElementById('sensitivity-slider');
    const sensitivityValue = document.getElementById('sensitivity-value');
    
    sensitivitySlider.addEventListener('input', (e) => {
      const value = e.target.value;
      this.sensitivity = value / 10;
      sensitivityValue.textContent = (value / 10).toFixed(1) + 'x';
    });
    
    // Audio toggle
    const audioToggle = document.getElementById('audio-toggle');
    const audioStatus = document.getElementById('audio-status');
    
    audioToggle.addEventListener('click', async () => {
      if (!this.audioEnabled) {
        try {
          await this.enableAudio();
          this.audioEnabled = true;
          audioToggle.textContent = 'Disable Microphone';
          audioToggle.classList.add('active');
          audioStatus.textContent = '🎤 Microphone Active';
          audioStatus.classList.add('active');
        } catch (error) {
          console.error('Error enabling audio:', error);
          audioStatus.textContent = '❌ Microphone Access Denied';
          audioStatus.classList.add('active');
        }
      } else {
        this.disableAudio();
        this.audioEnabled = false;
        audioToggle.textContent = 'Enable Microphone';
        audioToggle.classList.remove('active');
        audioStatus.textContent = '';
        audioStatus.classList.remove('active');
      }
    });
  }
  
  async enableAudio() {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    this.analyser = this.audioContext.createAnalyser();
    this.analyser.fftSize = 256;
    
    const bufferLength = this.analyser.frequencyBinCount;
    this.dataArray = new Uint8Array(bufferLength);
    
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.microphone = this.audioContext.createMediaStreamSource(stream);
    this.microphone.connect(this.analyser);
  }
  
  disableAudio() {
    if (this.microphone) {
      this.microphone.disconnect();
      this.microphone = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }
  
  getAudioLevel() {
    if (!this.audioEnabled || !this.analyser) {
      return 0;
    }
    
    this.analyser.getByteFrequencyData(this.dataArray);
    
    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    
    const average = sum / this.dataArray.length;
    return (average / 255) * this.sensitivity;
  }
  
  drawOrb() {
    const centerX = this.canvas.width / 2;
    const centerY = this.canvas.height / 2;
    
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // Get audio level and update size
    const audioLevel = this.getAudioLevel();
    this.targetSize = this.baseSize + (audioLevel * 100);
    this.currentSize += (this.targetSize - this.currentSize) * 0.1;
    
    // Breathing effect
    this.pulsePhase += 0.02;
    const breathe = Math.sin(this.pulsePhase) * 10;
    const finalSize = this.currentSize + breathe;
    
    // Save context for rotation
    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate(this.rotation);
    
    // Draw outer glow layers
    for (let i = 0; i < 3; i++) {
      const glowSize = finalSize + (i * 40);
      const gradient = this.ctx.createRadialGradient(0, 0, 0, 0, 0, glowSize);
      
      if (i === 0) {
        gradient.addColorStop(0, 'rgba(236, 72, 153, 0.3)');
        gradient.addColorStop(0.5, 'rgba(236, 72, 153, 0.1)');
      } else if (i === 1) {
        gradient.addColorStop(0, 'rgba(167, 139, 250, 0.2)');
        gradient.addColorStop(0.5, 'rgba(167, 139, 250, 0.05)');
      } else {
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.15)');
        gradient.addColorStop(0.5, 'rgba(59, 130, 246, 0.02)');
      }
      
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      this.ctx.beginPath();
      this.ctx.arc(0, 0, glowSize, 0, Math.PI * 2);
      this.ctx.fillStyle = gradient;
      this.ctx.fill();
    }
    
    // Draw main orb with gradient
    const mainGradient = this.ctx.createRadialGradient(
      -finalSize * 0.3, -finalSize * 0.3, 0,
      0, 0, finalSize
    );
    
    mainGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    mainGradient.addColorStop(0.2, 'rgba(167, 139, 250, 0.8)');
    mainGradient.addColorStop(0.5, 'rgba(236, 72, 153, 0.7)');
    mainGradient.addColorStop(0.8, 'rgba(59, 130, 246, 0.6)');
    mainGradient.addColorStop(1, 'rgba(20, 10, 40, 0.9)');
    
    this.ctx.beginPath();
    this.ctx.arc(0, 0, finalSize, 0, Math.PI * 2);
    this.ctx.fillStyle = mainGradient;
    this.ctx.fill();
    
    // Add shine effect
    const shineGradient = this.ctx.createRadialGradient(
      -finalSize * 0.4, -finalSize * 0.4, 0,
      -finalSize * 0.4, -finalSize * 0.4, finalSize * 0.6
    );
    
    shineGradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    shineGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    shineGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    this.ctx.beginPath();
    this.ctx.arc(-finalSize * 0.3, -finalSize * 0.3, finalSize * 0.5, 0, Math.PI * 2);
    this.ctx.fillStyle = shineGradient;
    this.ctx.fill();
    
    // Add inner rings (spinning effect)
    for (let i = 0; i < 2; i++) {
      const ringOffset = (this.rotation * (i + 1) * 50) % (Math.PI * 2);
      const ringGradient = this.ctx.createRadialGradient(0, 0, finalSize * 0.3, 0, 0, finalSize * 0.7);
      
      if (i === 0) {
        ringGradient.addColorStop(0, 'rgba(167, 139, 250, 0)');
        ringGradient.addColorStop(0.5, 'rgba(167, 139, 250, 0.3)');
        ringGradient.addColorStop(1, 'rgba(167, 139, 250, 0)');
      } else {
        ringGradient.addColorStop(0, 'rgba(236, 72, 153, 0)');
        ringGradient.addColorStop(0.5, 'rgba(236, 72, 153, 0.2)');
        ringGradient.addColorStop(1, 'rgba(236, 72, 153, 0)');
      }
      
      this.ctx.save();
      this.ctx.rotate(ringOffset);
      this.ctx.globalAlpha = 0.5;
      
      this.ctx.beginPath();
      this.ctx.ellipse(0, 0, finalSize * 0.7, finalSize * 0.3, 0, 0, Math.PI * 2);
      this.ctx.fillStyle = ringGradient;
      this.ctx.fill();
      
      this.ctx.restore();
    }
    
    this.ctx.restore();
    
    // Update rotation
    this.rotation += this.rotationSpeed;
  }
  
  animate() {
    this.drawOrb();
    requestAnimationFrame(() => this.animate());
  }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  new EtherealOrb();
});
