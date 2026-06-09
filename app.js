(function () {
  const data = window.SITE_DATA;
  const playerDuration = 210;

  const nickname = document.getElementById("nickname");
  const profileMeta = document.getElementById("profileMeta");
  const introList = document.getElementById("introList");
  const portrait = document.getElementById("portrait");
  const portraitButton = document.getElementById("portraitButton");
  const moodBubble = document.getElementById("moodBubble");
  const chartTitle = document.getElementById("chartTitle");
  const chartNote = document.getElementById("chartNote");
  const barChart = document.getElementById("barChart");
  const themeToggle = document.getElementById("themeToggle");
  const surpriseButton = document.getElementById("surpriseButton");
  const surpriseText = document.getElementById("surpriseText");
  const confettiLayer = document.getElementById("confettiLayer");
  const playerCard = document.getElementById("player");
  const playerRank = document.getElementById("playerRank");
  const playerTitle = document.getElementById("playerTitle");
  const playerArtist = document.getElementById("playerArtist");
  const playerScore = document.getElementById("playerScore");
  const waveform = document.getElementById("waveform");
  const progressFill = document.getElementById("progressFill");
  const elapsedTime = document.getElementById("elapsedTime");
  const prevTrack = document.getElementById("prevTrack");
  const nextTrack = document.getElementById("nextTrack");
  const playToggle = document.getElementById("playToggle");
  const topScore = document.getElementById("topScore");
  const topSong = document.getElementById("topSong");
  const averageScore = document.getElementById("averageScore");
  const detailRank = document.getElementById("detailRank");
  const detailTitle = document.getElementById("detailTitle");
  const detailNote = document.getElementById("detailNote");
  const energySlider = document.getElementById("energySlider");
  const energyLabel = document.getElementById("energyLabel");

  let currentTrackIndex = 0;
  let isPlaying = false;
  let progress = 0;
  let progressTimer = null;
  let energyLevel = Number(energySlider.value);

  function setPortraitFallback(profile) {
    portrait.removeAttribute("src");
    portrait.alt = "未设置代表图片";
    portraitButton.dataset.initial = profile.fallbackInitial || "我";
  }

  function splitTrackLabel(label) {
    const separator = " - ";
    if (!label.includes(separator)) {
      return { title: label, artist: "未知来源" };
    }

    const pieces = label.split(separator);
    return {
      title: pieces.slice(0, -1).join(separator).trim(),
      artist: pieces[pieces.length - 1].trim()
    };
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = String(seconds % 60).padStart(2, "0");
    return `${minutes}:${rest}`;
  }

  function getTrackNote(track, index) {
    if (track.note) {
      return track.note;
    }

    const score = Number(track.value) || 0;
    if (score >= 9.8) {
      return "高分循环曲，适合把耳机音量调高一点。";
    }
    if (score >= 9.3) {
      return "稳定进入收藏区，属于越听越有画面感的一类。";
    }
    if (score >= 8.8) {
      return "适合在赶 DDL 的间隙补充一点精神燃料。";
    }
    return `Top ${index + 1} 留名，说明它依然能准确击中某个瞬间。`;
  }

  function renderStats() {
    const items = data.chart.items;
    const values = items.map((item) => Number(item.value) || 0);
    const max = Math.max(...values);
    const maxIndex = values.indexOf(max);
    const average = values.reduce((sum, value) => sum + value, 0) / values.length;
    const topTrack = splitTrackLabel(items[maxIndex].label);

    topScore.textContent = `${max}${data.chart.unit}`;
    topSong.textContent = topTrack.title;
    averageScore.textContent = `${average.toFixed(2)}${data.chart.unit}`;
  }

  function renderProfile() {
    const profile = data.profile;
    nickname.textContent = profile.nickname;
    profileMeta.textContent = `${profile.major} / ${profile.grade}`;
    portraitButton.dataset.initial = profile.fallbackInitial || "我";

    introList.innerHTML = "";
    profile.intros.forEach((line) => {
      const p = document.createElement("p");
      p.textContent = line;
      introList.appendChild(p);
    });

    portrait.onerror = () => setPortraitFallback(profile);

    if (profile.image) {
      portrait.src = profile.image;
      portrait.alt = `${profile.nickname} 的代表图片`;
    } else {
      setPortraitFallback(profile);
    }
  }

  function renderChart() {
    const chart = data.chart;
    const values = chart.items.map((item) => Number(item.value) || 0);
    const max = Math.max(...values, 1);
    chartTitle.textContent = chart.title;
    chartNote.textContent = chart.note;
    barChart.innerHTML = "";

    chart.items.forEach((item, index) => {
      const valueNumber = Number(item.value) || 0;
      const row = document.createElement("button");
      row.className = "bar-row";
      row.type = "button";
      row.dataset.index = String(index);

      const label = document.createElement("span");
      label.className = "bar-label";
      label.textContent = item.label;
      label.title = item.label;

      const track = document.createElement("span");
      track.className = "bar-track";
      track.setAttribute("aria-hidden", "true");

      const fill = document.createElement("span");
      fill.className = "bar-fill";
      fill.style.width = `${Math.max((valueNumber / max) * 100, 4)}%`;
      fill.style.transitionDelay = `${index * 35}ms`;

      const value = document.createElement("span");
      value.className = "bar-value";
      value.textContent = `${valueNumber}${chart.unit}`;

      row.setAttribute("aria-label", `播放第 ${index + 1} 首：${item.label}，评分 ${valueNumber}${chart.unit}`);
      row.addEventListener("click", (event) => {
        createRipple(event, row);
        selectTrack(index, true);
      });
      track.appendChild(fill);
      row.append(label, track, value);
      barChart.appendChild(row);
    });
  }

  function updateActiveTrack() {
    Array.from(barChart.querySelectorAll(".bar-row")).forEach((row) => {
      row.classList.toggle("is-active", Number(row.dataset.index) === currentTrackIndex);
    });
  }

  function renderPlayer() {
    const track = data.chart.items[currentTrackIndex];
    const parsed = splitTrackLabel(track.label);
    const valueNumber = Number(track.value) || 0;
    const percent = (progress / playerDuration) * 100;

    playerRank.textContent = `#${String(currentTrackIndex + 1).padStart(2, "0")}`;
    playerTitle.textContent = parsed.title;
    playerArtist.textContent = parsed.artist;
    playerScore.textContent = `${valueNumber}${data.chart.unit}`;
    progressFill.style.width = `${Math.min(percent, 100)}%`;
    elapsedTime.textContent = formatTime(progress);
    playToggle.textContent = isPlaying ? "Ⅱ" : "▶";
    playToggle.setAttribute("aria-label", isPlaying ? "暂停虚拟播放" : "开始虚拟播放");
    playerCard.classList.toggle("is-playing", isPlaying);
    waveform.classList.toggle("is-playing", isPlaying);
    waveform.dataset.energy = String(energyLevel);
    detailRank.textContent = `#${String(currentTrackIndex + 1).padStart(2, "0")}`;
    detailTitle.textContent = `${parsed.title} - ${parsed.artist}`;
    detailNote.textContent = getTrackNote(track, currentTrackIndex);
    updateActiveTrack();
  }

  function selectTrack(index, autoPlay) {
    currentTrackIndex = (index + data.chart.items.length) % data.chart.items.length;
    progress = 0;
    if (autoPlay) {
      isPlaying = true;
      startProgress();
    }
    renderPlayer();
  }

  function startProgress() {
    stopProgress();
    progressTimer = setInterval(() => {
      progress += 1;
      if (progress > playerDuration) {
        selectTrack(currentTrackIndex + 1, true);
        return;
      }
      renderPlayer();
    }, 1000);
  }

  function stopProgress() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
  }

  function togglePlayback() {
    isPlaying = !isPlaying;
    if (isPlaying) {
      startProgress();
    } else {
      stopProgress();
    }
    renderPlayer();
  }

  function cycleAvatarLine() {
    const lines = data.easterEgg.avatarLines;
    const current = Number(portraitButton.dataset.index || 0);
    moodBubble.textContent = lines[current % lines.length];
    portraitButton.dataset.index = String(current + 1);
    burstConfetti(12);
  }

  function drawStatusCard() {
    const cards = data.easterEgg.statusCards;
    const index = Math.floor(Math.random() * cards.length);
    surpriseText.textContent = cards[index];
    burstConfetti(18);
  }

  function burstConfetti(count) {
    const colors = ["#f26d5b", "#f4b942", "#2f9c95", "#5d7edc", "#ffffff"];
    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.animationDelay = `${Math.random() * 0.2}s`;
      piece.style.transform = `rotate(${Math.random() * 180}deg)`;
      confettiLayer.appendChild(piece);
      setTimeout(() => piece.remove(), 1300);
    }
  }

  function createRipple(event, target) {
    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${event.clientY - rect.top - size / 2}px`;
    target.appendChild(ripple);
    setTimeout(() => ripple.remove(), 650);
  }

  function installRipples() {
    const selectors = [
      ".icon-button",
      ".primary-button",
      ".portrait-wrap",
      ".control-button",
      ".play-button"
    ];
    document.querySelectorAll(selectors.join(",")).forEach((element) => {
      element.classList.add("ripple-host");
      element.addEventListener("click", (event) => createRipple(event, element));
    });
  }

  function updateEnergy() {
    energyLevel = Number(energySlider.value);
    const labels = {
      1: "低电量漫游",
      2: "平衡循环",
      3: "上头模式"
    };
    energyLabel.textContent = labels[energyLevel];
    waveform.dataset.energy = String(energyLevel);
    document.body.dataset.energy = String(energyLevel);
  }

  function toggleTheme() {
    document.body.classList.toggle("light-theme");
    themeToggle.textContent = document.body.classList.contains("light-theme") ? "☀" : "☾";
  }

  renderProfile();
  renderStats();
  renderChart();
  renderPlayer();
  updateEnergy();
  installRipples();

  portraitButton.addEventListener("click", cycleAvatarLine);
  surpriseButton.addEventListener("click", drawStatusCard);
  themeToggle.addEventListener("click", toggleTheme);
  playToggle.addEventListener("click", togglePlayback);
  prevTrack.addEventListener("click", () => selectTrack(currentTrackIndex - 1, isPlaying));
  nextTrack.addEventListener("click", () => selectTrack(currentTrackIndex + 1, isPlaying));
  energySlider.addEventListener("input", updateEnergy);
})();
