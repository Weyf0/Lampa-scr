Lampa.Plugin.register('top_dubbing_selector', {
  name: 'Top Dubbing Selector',
  description: 'Поддержка озвучек AniDUB, Dream Cast, SHIZA Project, JAM',
  version: '1.0',
  icon: 'https://cdn-icons-png.flaticon.com/512/135/135722.png',
  init: function() {
    // Стили для интерфейса
    const css = `
      .dubbing-selector {
        position: absolute;
        bottom: 70px;
        right: 20px;
        background: rgba(0,0,0,0.85);
        border-radius: 8px;
        padding: 10px;
        z-index: 10000;
        max-height: 300px;
        overflow-y: auto;
        min-width: 180px;
        display: none;
      }
      .dubbing-selector.visible {
        display: block;
      }
      .dubbing-btn {
        background: #3d3d3d;
        color: white;
        border: none;
        border-radius: 4px;
        padding: 8px 12px;
        margin: 0 5px;
        cursor: pointer;
        font-weight: 500;
      }
      .dubbing-item {
        padding: 8px 12px;
        cursor: pointer;
        border-bottom: 1px solid #333;
        transition: background 0.3s;
        white-space: nowrap;
      }
      .dubbing-item:hover {
        background: #2a4365;
      }
      .dubbing-item.active {
        background: #2c5282;
        color: #63b3ed;
      }
    `;
    $('<style>').html(css).appendTo('head');
    
    // Основная логика
    this.createSelector();
    this.integrateWithPlayer();
  },
  
  // Создаем UI элементы
  createSelector: function() {
    this.container = $('<div>', {class: 'dubbing-selector'});
    this.toggleBtn = $('<button>', {
      class: 'dubbing-btn',
      html: 'Озвучка',
      click: () => this.toggleSelector()
    });
    
    $('body').append(this.container);
  },
  
  // Интеграция с плеером
  integrateWithPlayer: function() {
    Lampa.Player.addListener((event) => {
      if (event.type === 'start') {
        $('.player-controls .control').first().before(this.toggleBtn);
        this.parseDubbingData(event.item);
      }
    });
  },
  
  // Парсинг данных об озвучках
  parseDubbingData: function(item) {
    this.container.empty();
    const allowedStudios = ["AniDUB", "Dream Cast", "SHIZA Project", "JAM"];
    let foundStudios = 0;
    
    // Поиск доступных озвучек в данных плеера
    const tracks = Lampa.Player.player().audioTracks();
    tracks.forEach(track => {
      const studio = this.matchStudio(track.label || track.language);
      if (studio && allowedStudios.includes(studio)) {
        this.addDubbingItem(track, studio);
        foundStudios++;
      }
    });
    
    // Альтернативный поиск в метаданных
    if (foundStudios === 0 && item.meta && item.meta.dubbing) {
      item.meta.dubbing.forEach(dub => {
        if (allowedStudios.includes(dub.studio)) {
          this.addDubbingItem({
            id: dub.id,
            label: dub.studio,
            language: dub.language
          }, dub.studio);
          foundStudios++;
        }
      });
    }
    
    // Скрываем кнопку если найдено < 2 озвучек
    this.toggleBtn.toggle(foundStudios > 1);
  },
  
  // Определяем студию по строке
  matchStudio: function(str) {
    str = str.toLowerCase();
    if (str.includes('anidub') || str.includes('анидаб')) return "AniDUB";
    if (str.includes('dreamcast') || str.includes('дримкаст')) return "Dream Cast";
    if (str.includes('shiza') || str.includes('шиза')) return "SHIZA Project";
    if (str.includes('jam') || str.includes('джам')) return "JAM";
    return null;
  },
  
  // Добавляем элемент в меню
  addDubbingItem: function(track, studio) {
    const item = $('<div>', {
      class: 'dubbing-item',
      html: studio,
      click: () => {
        this.switchAudioTrack(track);
        this.container.removeClass('visible');
      }
    });
    
    this.container.append(item);
  },
  
  // Переключение аудиодорожки
  switchAudioTrack: function(track) {
    try {
      const player = Lampa.Player.player();
      
      // Для HTML5 плеера
      if (player.setAudioTrack) {
        player.setAudioTrack(track);
      }
      // Для других плееров
      else if (player.audioTracks) {
        const tracks = player.audioTracks();
        const found = tracks.find(t => 
          t.id === track.id || t.language === track.language
        );
        if (found) player.selectAudioTrack(found);
      }
    } catch (e) {
      console.error('Dubbing switch error:', e);
    }
  },
  
  // Показать/скрыть меню
  toggleSelector: function() {
    this.container.toggleClass('visible');
  }
});

// Активация плагина
Lampa.Plugin.finish('top_dubbing_selector');