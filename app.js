/* ============================================
   COLOR STUDIO — SILA
   Application Logic
   ============================================ */

   (() => {
    'use strict';
  
    // ==========================================
    // Color Utilities
    // ==========================================
    const ColorUtils = {
      hexToRgb(hex) {
        hex = hex.replace('#', '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        if (hex.length !== 6) return null;
        const num = parseInt(hex, 16);
        if (isNaN(num)) return null;
        return {
          r: (num >> 16) & 255,
          g: (num >> 8) & 255,
          b: num & 255
        };
      },
  
      rgbToHex(r, g, b) {
        const clamp = (v) => Math.round(Math.max(0, Math.min(255, v)));
        return '#' + [r, g, b].map(x => {
          const hex = clamp(x).toString(16);
          return hex.length === 1 ? '0' + hex : hex;
        }).join('').toUpperCase();
      },
  
      rgbToHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, l = (max + min) / 2;
  
        if (max === min) {
          h = s = 0;
        } else {
          const d = max - min;
          s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
          switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
          }
          h /= 6;
        }
        return { h: h * 360, s: s * 100, l: l * 100 };
      },
  
      hslToRgb(h, s, l) {
        h /= 360; s /= 100; l /= 100;
        let r, g, b;
        if (s === 0) {
          r = g = b = l;
        } else {
          const hue2rgb = (p, q, t) => {
            if (t < 0) t += 1;
            if (t > 1) t -= 1;
            if (t < 1/6) return p + (q - p) * 6 * t;
            if (t < 1/2) return q;
            if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
          };
          const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
          const p = 2 * l - q;
          r = hue2rgb(p, q, h + 1/3);
          g = hue2rgb(p, q, h);
          b = hue2rgb(p, q, h - 1/3);
        }
        return { r: r * 255, g: g * 255, b: b * 255 };
      },
  
      rgbToCmyk(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const k = 1 - Math.max(r, g, b);
        if (k === 1) return { c: 0, m: 0, y: 0, k: 100 };
        return {
          c: Math.round(((1 - r - k) / (1 - k)) * 100),
          m: Math.round(((1 - g - k) / (1 - k)) * 100),
          y: Math.round(((1 - b - k) / (1 - k)) * 100),
          k: Math.round(k * 100)
        };
      },
  
      cmykToRgb(c, m, y, k) {
        c /= 100; m /= 100; y /= 100; k /= 100;
        return {
          r: Math.round(255 * (1 - c) * (1 - k)),
          g: Math.round(255 * (1 - m) * (1 - k)),
          b: Math.round(255 * (1 - y) * (1 - k))
        };
      },
  
      mixWithWhite(r, g, b, amount) {
        return {
          r: Math.round(r + (255 - r) * amount),
          g: Math.round(g + (255 - g) * amount),
          b: Math.round(b + (255 - b) * amount)
        };
      },
  
      mixWithBlack(r, g, b, amount) {
        return {
          r: Math.round(r * (1 - amount)),
          g: Math.round(g * (1 - amount)),
          b: Math.round(b * (1 - amount))
        };
      },
  
      desaturate(r, g, b, amount) {
        const hsl = ColorUtils.rgbToHsl(r, g, b);
        hsl.s = hsl.s * (1 - amount);
        return ColorUtils.hslToRgb(hsl.h, hsl.s, hsl.l);
      },
  
      // Generate 50-900 scale
      generateScale(r, g, b) {
        const scale = {};
        const ratios = {
          50: 0.95, 100: 0.85, 200: 0.70, 300: 0.50, 400: 0.25,
          500: 0, 600: 0.15, 700: 0.35, 800: 0.55, 900: 0.75
        };
        for (const [key, ratio] of Object.entries(ratios)) {
          let color;
          if (ratio === 0) color = { r, g, b };
          else if (key < 500) color = ColorUtils.mixWithWhite(r, g, b, ratio);
          else color = ColorUtils.mixWithBlack(r, g, b, ratio);
          scale[key] = color;
        }
        return scale;
      },
  
      generateLightTints(r, g, b) {
        const steps = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
        return steps.map(step => ColorUtils.mixWithWhite(r, g, b, step));
      },
  
      generateGrayTints(r, g, b) {
        const steps = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
        return steps.map(step => ColorUtils.desaturate(r, g, b, step));
      },
  
      generateDarkShades(r, g, b) {
        const steps = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
        return steps.map(step => ColorUtils.mixWithBlack(r, g, b, step));
      },
  
      generateAlphaScale(r, g, b) {
        const steps = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10, 5, 0];
        return steps.map(alpha => ({ r, g, b, alpha }));
      }
    };
  
    // ==========================================
    // Contrast Utilities (WCAG)
    // ==========================================
    const ContrastUtils = {
      getLuminance(r, g, b) {
        const [rs, gs, bs] = [r, g, b].map(c => {
          c = c / 255;
          return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
      },
  
      getContrastRatio(lum1, lum2) {
        const lighter = Math.max(lum1, lum2);
        const darker = Math.min(lum1, lum2);
        return (lighter + 0.05) / (darker + 0.05);
      },
  
      getContrastColor(r, g, b) {
        const luminance = ContrastUtils.getLuminance(r, g, b);
        return luminance > 0.179 ? '#000000' : '#ffffff';
      },
  
      getContrastColorWithAlpha(r, g, b, alpha, bgR = 10, bgG = 10, bgB = 12) {
        const a = alpha / 100;
        const blendedR = Math.round(r * a + bgR * (1 - a));
        const blendedG = Math.round(g * a + bgG * (1 - a));
        const blendedB = Math.round(b * a + bgB * (1 - a));
        return ContrastUtils.getContrastColor(blendedR, blendedG, blendedB);
      },
   
      getWcagLevel(r, g, b, bgR = 10, bgG = 10, bgB = 12) {
        const lum1 = ContrastUtils.getLuminance(r, g, b);
        const lum2 = ContrastUtils.getLuminance(bgR, bgG, bgB);
        const ratio = ContrastUtils.getContrastRatio(lum1, lum2);
        return {
          ratio: ratio.toFixed(2),
          aa: ratio >= 4.5,
          aaa: ratio >= 7,
          aaLarge: ratio >= 3,
          aaaLarge: ratio >= 4.5
        };
      }
    };
  
    // ==========================================
    // State
    // ==========================================
    const defaultSettings = {
      showExtendedPalettes: true,
      saveHistory: true,
      showHexCodes: true
    };

    const loadStoredJson = (key, fallback) => {
      try {
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) : fallback;
      } catch {
        return fallback;
      }
    };

    const state = {
      color: loadStoredJson('sila-last-color', { r: 255, g: 255, b: 255 }),
      alpha: loadStoredJson('sila-last-alpha', 100),
      palette: null,
      activeView: 'generator',
      contrastBackground: '#FFFFFF',
      history: loadStoredJson('sila-color-history', []),
      settings: { ...defaultSettings, ...loadStoredJson('sila-color-settings', {}) }
    };
  
    // ==========================================
    // DOM References
    // ==========================================
    const DOM = {
      hexInput: document.getElementById('hexInput'),
      pickerBtn: document.getElementById('pickerBtn'),
      pickerBtnColor: document.getElementById('pickerBtnColor'),
      rSlider: document.getElementById('rSlider'),
      gSlider: document.getElementById('gSlider'),
      bSlider: document.getElementById('bSlider'),
      cSlider: document.getElementById('cSlider'),
      mSlider: document.getElementById('mSlider'),
      ySlider: document.getElementById('ySlider'),
      kSlider: document.getElementById('kSlider'),
      alphaSlider: document.getElementById('alphaSlider'),
      previewBox: document.getElementById('previewBox'),
      paletteContainer: document.getElementById('paletteContainer'),
      formatsContainer: document.getElementById('formatsContainer'),
      toast: document.getElementById('toast'),
      toastText: document.getElementById('toastText'),
      sidebarSwatch: document.getElementById('sidebarSwatch'),
      sidebarHex: document.getElementById('sidebarHex'),
      paletteViewContainer: document.getElementById('paletteViewContainer'),
      contrastBgInput: document.getElementById('contrastBgInput'),
      contrastBgPicker: document.getElementById('contrastBgPicker'),
      contrastPickerBtn: document.getElementById('contrastPickerBtn'),
      contrastForeground: document.getElementById('contrastForeground'),
      contrastPreview: document.getElementById('contrastPreview'),
      contrastRatio: document.getElementById('contrastRatio'),
      contrastNormal: document.getElementById('contrastNormal'),
      contrastLarge: document.getElementById('contrastLarge'),
      historyContainer: document.getElementById('historyContainer'),
      showExtendedPalettes: document.getElementById('showExtendedPalettes'),
      saveHistory: document.getElementById('saveHistory'),
      showHexCodes: document.getElementById('showHexCodes'),
      customPicker: document.getElementById('customPicker'),
      satBrightCanvas: document.getElementById('satBrightCanvas'),
      hueCanvas: document.getElementById('hueCanvas'),
      hueThumb: document.getElementById('hueThumb'),
      pickerCrosshair: document.getElementById('pickerCrosshair'),
      pickerPreviewSwatch: document.getElementById('pickerPreviewSwatch'),
      pickerPreviewHex: document.getElementById('pickerPreviewHex'),
      pickerPreviewRgb: document.getElementById('pickerPreviewRgb'),
      pickerClose: document.getElementById('pickerClose'),
      pickerEyeBtn: document.getElementById('pickerEyeBtn'),
      pickerEyeInput: document.getElementById('pickerEyeInput')
    };
  
    // ==========================================
    // UI Updates
    // ==========================================
    function updateUI(source) {
      const { r, g, b } = state.color;
      const alpha = state.alpha;
      const hex = ColorUtils.rgbToHex(r, g, b);
      const cmyk = ColorUtils.rgbToCmyk(r, g, b);
      const hsl = ColorUtils.rgbToHsl(r, g, b);
      const alphaDecimal = alpha / 100;
  
      // Keep an in-progress manual HEX value intact until it is committed.
      if (source !== 'hex' && document.activeElement !== DOM.hexInput) DOM.hexInput.value = hex;
      if (source !== 'rgb') {
        DOM.rSlider.value = r;
        DOM.gSlider.value = g;
        DOM.bSlider.value = b;
      }
      if (source !== 'cmyk') {
        DOM.cSlider.value = cmyk.c;
        DOM.mSlider.value = cmyk.m;
        DOM.ySlider.value = cmyk.y;
        DOM.kSlider.value = cmyk.k;
      }
      if (source !== 'alpha') DOM.alphaSlider.value = alpha;
  
      // Update labels
      document.getElementById('rVal').textContent = r;
      document.getElementById('gVal').textContent = g;
      document.getElementById('bVal').textContent = b;
      document.getElementById('cVal').textContent = cmyk.c + '%';
      document.getElementById('mVal').textContent = cmyk.m + '%';
      document.getElementById('yVal').textContent = cmyk.y + '%';
      document.getElementById('kVal').textContent = cmyk.k + '%';
      document.getElementById('alphaVal').textContent = alpha + '%';
      document.getElementById('hslValue').textContent =
        `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`;
      document.getElementById('hexInfo').textContent = hex;
      document.getElementById('rgbInfo').textContent = `rgb(${r}, ${g}, ${b})`;
      document.getElementById('cmykInfo').textContent =
        `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
  
      // Update picker and alpha control
      DOM.pickerBtnColor.style.background = hex;
      DOM.pickerEyeInput.value = hex;
      DOM.alphaSlider.style.setProperty('--alpha-color', `rgb(${r}, ${g}, ${b})`);
   
      // The checkerboard is a stable base layer; selected color is a separate overlay.
      DOM.previewBox.style.setProperty('--preview-color', `rgba(${r}, ${g}, ${b}, ${alphaDecimal})`);
      DOM.previewBox.setAttribute('data-hex', alpha < 100 ? `${hex} / ${alpha}%` : hex);
   
      // Sidebar swatch uses the same compositing model as the preview.
      DOM.sidebarSwatch.style.setProperty('--swatch-color', `rgba(${r}, ${g}, ${b}, ${alphaDecimal})`);
      DOM.sidebarHex.textContent = alpha < 100
        ? `rgba(${r}, ${g}, ${b}, ${alphaDecimal.toFixed(2)})`
        : hex;
  
      // Update WCAG info
      const wcag = ContrastUtils.getWcagLevel(r, g, b);
      document.getElementById('luminanceVal').textContent =
        ContrastUtils.getLuminance(r, g, b).toFixed(3);
      document.getElementById('wcagAA').textContent =
        wcag.aa ? `AA ${wcag.ratio}:1` : `Ниже AA ${wcag.ratio}:1`;
      document.getElementById('wcagAAA').textContent =
        wcag.aaa ? `AAA ${wcag.ratio}:1` : `Ниже AAA ${wcag.ratio}:1`;
   
      generatePalette();
      updateFormats();
      updateContrastView();
    }
  
    function generatePalette() {
      const { r, g, b } = state.color;
      const scale = ColorUtils.generateScale(r, g, b);
      const lightTints = ColorUtils.generateLightTints(r, g, b);
      const grayTints = ColorUtils.generateGrayTints(r, g, b);
      const darkShades = ColorUtils.generateDarkShades(r, g, b);
      const alphaScale = ColorUtils.generateAlphaScale(r, g, b);
  
      state.palette = {
        base: { r, g, b, alpha: state.alpha, hex: ColorUtils.rgbToHex(r, g, b) },
        scale, lightTints, grayTints, darkShades, alphaScale
      };
  
      const primaryScale = renderPaletteSection(
        'Основные оттенки (50-900)',
        '10 токенов: от самого светлого оттенка 50 до самого тёмного 900. Базовый цвет всегда находится на отметке 500.',
        Object.entries(scale),
        true
      );
      const extendedPalettes = state.settings.showExtendedPalettes ? `
        ${renderPaletteSection(
          'Светлые оттенки',
          'Создаются добавлением белого цвета к базовому. Пастельные тона для мягких фонов и подсветки.',
          lightTints.map((c, i) => [i, c]),
          false
        )}
        ${renderPaletteSection(
          'Серые оттенки',
          'Создаются десатурацией базового цвета. Приглушённые оттенки для сложных интерфейсных сочетаний.',
          grayTints.map((c, i) => [i, c]),
          false
        )}
        ${renderPaletteSection(
          'Тёмные оттенки',
          'Создаются добавлением чёрного к базовому. Глубокие тона для фонов, hover-состояний и контрастных блоков.',
          darkShades.map((c, i) => [i, c]),
          false
        )}
        ${renderAlphaSection(alphaScale)}
      ` : '';

      DOM.paletteContainer.innerHTML = primaryScale + extendedPalettes;
      DOM.paletteViewContainer.innerHTML = primaryScale;
    }
  
    function renderPaletteSection(title, desc, entries, isScale) {
      let html = `
        <div class="palette-card">
          <div class="palette-header">
            <div class="palette-title">${title}</div>
            <div class="palette-desc">${desc}</div>
          </div>
          <div class="color-grid">
      `;
  
      for (const [key, color] of entries) {
        const hex = ColorUtils.rgbToHex(color.r, color.g, color.b);
        const textColor = ContrastUtils.getContrastColor(color.r, color.g, color.b);
        const isBase = isScale && key === '500';
        const label = isScale ? key : '';
  
        html += `
          <div class="color-swatch ${isBase ? 'base' : ''}"
               style="background: ${hex}; color: ${textColor};"
               onclick="window.SILA.copyColor('${hex}', event)"
               title="${hex}">
            <div class="swatch-top ${state.settings.showHexCodes ? 'is-visible' : ''}">${hex}</div>
            <div class="swatch-bottom">
              <span class="swatch-label">${label}</span>
              <span class="swatch-hex">${hex}</span>
            </div>
          </div>
        `;
      }
  
      html += `</div></div>`;
      return html;
    }
  
    function renderAlphaSection(alphaScale) {
      let html = `
        <div class="palette-card">
          <div class="palette-header">
            <div class="palette-title">Прозрачность (Alpha)</div>
            <div class="palette-desc">
              Шкала прозрачности базового цвета. Используется для overlay-эффектов,
              полупрозрачных фонов и слоёв.
            </div>
          </div>
          <div class="color-grid">
      `;
  
      for (const color of alphaScale) {
        const hex = ColorUtils.rgbToHex(color.r, color.g, color.b);
        const alphaDecimal = color.alpha / 100;
        const textColor = ContrastUtils.getContrastColorWithAlpha(
          color.r, color.g, color.b, color.alpha
        );
        const label = color.alpha === 100 ? '100%' : color.alpha + '%';
  
        html += `
          <div class="color-swatch alpha-swatch"
               style="--alpha-overlay: rgba(${color.r}, ${color.g}, ${color.b}, ${alphaDecimal}); color: ${textColor};"
               onclick="window.SILA.copyColor('rgba(${color.r}, ${color.g}, ${color.b}, ${alphaDecimal})', event)"
               title="rgba(${color.r}, ${color.g}, ${color.b}, ${alphaDecimal})">
            <div class="swatch-top ${state.settings.showHexCodes ? 'is-visible' : ''}">rgba(${color.r}, ${color.g}, ${color.b}, ${alphaDecimal})</div>
            <div class="swatch-bottom">
              <span class="swatch-label">${label}</span>
              <span class="swatch-hex">${Math.round(alphaDecimal * 255).toString(16).padStart(2, '0').toUpperCase()}</span>
            </div>
          </div>
        `;
      }
  
      html += `</div></div>`;
      return html;
    }
  
    function updateFormats() {
      const { r, g, b } = state.color;
      const alpha = state.alpha;
      const hex = ColorUtils.rgbToHex(r, g, b);
      const cmyk = ColorUtils.rgbToCmyk(r, g, b);
      const hsl = ColorUtils.rgbToHsl(r, g, b);
      const a = alpha / 100;
      const alphaHex = Math.round(a * 255).toString(16).padStart(2, '0').toUpperCase();
  
      const formats = [
        { label: 'HEX', value: hex },
        { label: 'HEX + Alpha', value: `${hex}${alphaHex}` },
        { label: 'RGB', value: `rgb(${r}, ${g}, ${b})` },
        { label: 'RGBA', value: `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})` },
        { label: 'HSL', value: `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)` },
        { label: 'HSLA', value: `hsla(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%, ${a.toFixed(2)})` },
        { label: 'CMYK', value: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)` },
        { label: 'CSS Variable', value: `--color-primary: ${hex};` },
        { label: 'Tailwind', value: `bg-[${hex.toLowerCase()}]` },
        { label: 'SwiftUI', value: `Color(red: ${(r/255).toFixed(2)}, green: ${(g/255).toFixed(2)}, blue: ${(b/255).toFixed(2)}, opacity: ${a.toFixed(2)})` }
      ];
  
      DOM.formatsContainer.innerHTML = formats.map(f => `
        <div class="format-card" onclick="window.SILA.copyFormat(this, event)">
          <div class="format-label">${f.label}</div>
          <div class="format-value">${f.value}</div>
          <div class="copy-hint">Нажмите чтобы скопировать</div>
        </div>
      `).join('');
    }
  
    // ==========================================
    // Toast
    // ==========================================
    let toastTimeout;
    function showToast(message) {
      DOM.toastText.textContent = message;
      DOM.toast.classList.add('show');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        DOM.toast.classList.remove('show');
      }, 2000);
    }
  
    // ==========================================
    // Export Functions
    // ==========================================
    function downloadFile(content, filename, type) {
      const blob = new Blob([content], { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Экспортировано: ${filename}`);
    }
  
    const Exports = {
      json() {
        if (!state.palette) return;
        const data = {
          name: 'SILA Color Palette',
          generatedAt: new Date().toISOString(),
          baseColor: {
            hex: state.palette.base.hex,
            rgb: state.palette.base,
            alpha: state.alpha / 100
          },
          scale: Object.fromEntries(
            Object.entries(state.palette.scale).map(([k, v]) =>
              [k, ColorUtils.rgbToHex(v.r, v.g, v.b)])
          ),
          lightTints: state.palette.lightTints.map(c => ColorUtils.rgbToHex(c.r, c.g, c.b)),
          grayTints: state.palette.grayTints.map(c => ColorUtils.rgbToHex(c.r, c.g, c.b)),
          darkShades: state.palette.darkShades.map(c => ColorUtils.rgbToHex(c.r, c.g, c.b)),
          alphaScale: state.palette.alphaScale.map(c => ({
            alpha: c.alpha,
            rgba: `rgba(${c.r}, ${c.g}, ${c.b}, ${(c.alpha/100).toFixed(2)})`
          }))
        };
        downloadFile(JSON.stringify(data, null, 2), 'sila-palette.json', 'application/json');
      },
  
      md() {
        if (!state.palette) return;
        const base = state.palette.base.hex;
        let md = `# SILA Color Palette\n\n**Base Color:** ${base}\n**Alpha:** ${state.alpha}%\n\n## Scale (50-900)\n\n| Shade | HEX |\n|-------|-----|\n`;
        for (const [k, v] of Object.entries(state.palette.scale)) {
          md += `| ${k} | \`${ColorUtils.rgbToHex(v.r, v.g, v.b)}\` |\n`;
        }
        md += `\n## Light Tints\n\n`;
        state.palette.lightTints.forEach((c, i) => {
          md += `- \`${ColorUtils.rgbToHex(c.r, c.g, c.b)}\`\n`;
        });
        md += `\n## Gray Tints\n\n`;
        state.palette.grayTints.forEach((c, i) => {
          md += `- \`${ColorUtils.rgbToHex(c.r, c.g, c.b)}\`\n`;
        });
        md += `\n## Dark Shades\n\n`;
        state.palette.darkShades.forEach((c, i) => {
          md += `- \`${ColorUtils.rgbToHex(c.r, c.g, c.b)}\`\n`;
        });
        md += `\n## Alpha Scale\n\n`;
        state.palette.alphaScale.forEach(c => {
          md += `- ${c.alpha}%: \`rgba(${c.r}, ${c.g}, ${c.b}, ${(c.alpha/100).toFixed(2)})\`\n`;
        });
        downloadFile(md, 'sila-palette.md', 'text/markdown');
      },
  
      css() {
        if (!state.palette) return;
        const a = state.alpha / 100;
        let css = `:root {\n  --color-base: ${state.palette.base.hex};\n  --color-base-rgb: ${state.palette.base.r}, ${state.palette.base.g}, ${state.palette.base.b};\n  --color-alpha: ${a.toFixed(2)};\n\n`;
        for (const [k, v] of Object.entries(state.palette.scale)) {
          css += `  --color-${k}: ${ColorUtils.rgbToHex(v.r, v.g, v.b)};\n`;
        }
        css += '\n  /* Light Tints */\n';
        state.palette.lightTints.forEach((c, i) => {
          css += `  --color-light-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        css += '\n  /* Gray Tints */\n';
        state.palette.grayTints.forEach((c, i) => {
          css += `  --color-gray-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        css += '\n  /* Dark Shades */\n';
        state.palette.darkShades.forEach((c, i) => {
          css += `  --color-dark-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        css += '\n  /* Alpha Scale */\n';
        state.palette.alphaScale.forEach(c => {
          css += `  --color-alpha-${c.alpha}: rgba(${c.r}, ${c.g}, ${c.b}, ${(c.alpha/100).toFixed(2)});\n`;
        });
        css += '}\n';
        downloadFile(css, 'sila-palette.css', 'text/css');
      },
  
      scss() {
        if (!state.palette) return;
        let scss = `$color-base: ${state.palette.base.hex};\n$color-alpha: ${state.alpha / 100};\n\n`;
        for (const [k, v] of Object.entries(state.palette.scale)) {
          scss += `$color-${k}: ${ColorUtils.rgbToHex(v.r, v.g, v.b)};\n`;
        }
        scss += '\n// Light Tints\n';
        state.palette.lightTints.forEach((c, i) => {
          scss += `$color-light-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        scss += '\n// Gray Tints\n';
        state.palette.grayTints.forEach((c, i) => {
          scss += `$color-gray-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        scss += '\n// Dark Shades\n';
        state.palette.darkShades.forEach((c, i) => {
          scss += `$color-dark-${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)};\n`;
        });
        scss += '\n// Alpha Scale\n';
        state.palette.alphaScale.forEach(c => {
          scss += `$color-alpha-${c.alpha}: rgba(${c.r}, ${c.g}, ${c.b}, ${(c.alpha/100).toFixed(2)});\n`;
        });
        downloadFile(scss, 'sila-palette.scss', 'text/x-scss');
      },
  
      txt() {
        if (!state.palette) return;
        let txt = `SILA Color Palette\nBase: ${state.palette.base.hex}\nAlpha: ${state.alpha}%\n\n`;
        txt += `SCALE (50-900):\n`;
        for (const [k, v] of Object.entries(state.palette.scale)) {
          txt += `  ${k}: ${ColorUtils.rgbToHex(v.r, v.g, v.b)}\n`;
        }
        txt += `\nLIGHT TINTS:\n`;
        state.palette.lightTints.forEach((c, i) => {
          txt += `  ${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)}\n`;
        });
        txt += `\nGRAY TINTS:\n`;
        state.palette.grayTints.forEach((c, i) => {
          txt += `  ${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)}\n`;
        });
        txt += `\nDARK SHADES:\n`;
        state.palette.darkShades.forEach((c, i) => {
          txt += `  ${i}: ${ColorUtils.rgbToHex(c.r, c.g, c.b)}\n`;
        });
        txt += `\nALPHA SCALE:\n`;
        state.palette.alphaScale.forEach(c => {
          txt += `  ${c.alpha}%: rgba(${c.r}, ${c.g}, ${c.b}, ${(c.alpha/100).toFixed(2)})\n`;
        });
        downloadFile(txt, 'sila-palette.txt', 'text/plain');
      },
  
      ase() {
        showToast('ASE формат требует серверной генерации. Используйте JSON.');
      }
    };
  
    function saveHistory() {
      try {
        localStorage.setItem('sila-last-color', JSON.stringify(state.color));
        localStorage.setItem('sila-last-alpha', JSON.stringify(state.alpha));
      } catch {}
      if (!state.settings.saveHistory) return;
      const hex = ColorUtils.rgbToHex(state.color.r, state.color.g, state.color.b);
      const entry = { hex, alpha: state.alpha, savedAt: Date.now() };
      state.history = [entry, ...state.history.filter(item => item.hex !== hex || item.alpha !== state.alpha)].slice(0, 24);
      try {
        localStorage.setItem('sila-color-history', JSON.stringify(state.history));
      } catch {}
      renderHistory();
    }

    function renderHistory() {
      if (!state.history.length) {
        DOM.historyContainer.innerHTML = '<div class="empty-state">История пока пуста. Измените цвет в генераторе, чтобы сохранить его здесь.</div>';
        return;
      }
      DOM.historyContainer.innerHTML = state.history.map((entry, index) => `
        <button class="history-item" type="button" data-history-index="${index}" style="--history-color: ${entry.hex};">
          <span class="history-swatch"></span>
          <span><strong>${entry.hex}</strong><small>${entry.alpha}% opacity</small></span>
        </button>
      `).join('');
    }

    function wcagBadge(ok) {
      return ok ? '✓' : '✗';
    }

    function updateContrastView() {
      const bg = ColorUtils.hexToRgb(state.contrastBackground) || { r: 255, g: 255, b: 255 };
      const { r, g, b } = state.color;
      const alpha = state.alpha / 100;
      const blended = {
        r: Math.round(r * alpha + bg.r * (1 - alpha)),
        g: Math.round(g * alpha + bg.g * (1 - alpha)),
        b: Math.round(b * alpha + bg.b * (1 - alpha))
      };
      const lumFg = ContrastUtils.getLuminance(blended.r, blended.g, blended.b);
      const lumBg = ContrastUtils.getLuminance(bg.r, bg.g, bg.b);
      const ratio = ContrastUtils.getContrastRatio(lumFg, lumBg);

      const passAA = ratio >= 4.5;
      const passAAA = ratio >= 7;
      const passAALarge = ratio >= 3;
      const passAAALarge = ratio >= 4.5;

      const foreground = alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})` : ColorUtils.rgbToHex(r, g, b);

      // Only write into the background input if it is not being edited right now.
      if (document.activeElement !== DOM.contrastBgInput) {
        DOM.contrastBgInput.value = state.contrastBackground;
      }
      DOM.contrastBgPicker.value = state.contrastBackground;
      DOM.contrastPickerBtn.style.background = state.contrastBackground;
      DOM.contrastForeground.textContent = foreground;
      DOM.contrastPreview.style.background = state.contrastBackground;
      DOM.contrastPreview.style.color = foreground;

      // Contrast ratio cell
      DOM.contrastRatio.textContent = `${ratio.toFixed(2)}:1`;
      DOM.contrastRatio.style.color = ratio >= 4.5 ? 'var(--accent-secondary)' : '#ff6666';

      // Normal text: AA 4.5:1 | AAA 7:1
      const normalParts = [];
      normalParts.push(`AA ${wcagBadge(passAA)}`);
      normalParts.push(`AAA ${wcagBadge(passAAA)}`);
      DOM.contrastNormal.innerHTML = normalParts.join('&nbsp; ');
      DOM.contrastNormal.style.color = passAA ? 'var(--accent-secondary)' : '#ff6666';

      // Large text: AA 3:1 | AAA 4.5:1
      const largeParts = [];
      largeParts.push(`AA ${wcagBadge(passAALarge)}`);
      largeParts.push(`AAA ${wcagBadge(passAAALarge)}`);
      DOM.contrastLarge.innerHTML = largeParts.join('&nbsp; ');
      DOM.contrastLarge.style.color = passAALarge ? 'var(--accent-secondary)' : '#ff6666';

      // Tag each sample in the preview with its WCAG data attribute
      DOM.contrastPreview.dataset.wcagNormal = passAA ? (passAAA ? 'aaa' : 'aa') : 'fail';
      DOM.contrastPreview.dataset.wcagLarge = passAALarge ? (passAAALarge ? 'aaa' : 'aa') : 'fail';
    }

    function switchView(view, skipIndicator) {
      state.activeView = view;
      document.querySelectorAll('.app-view').forEach(item => item.classList.toggle('active', item.dataset.view === view));
      document.querySelectorAll('.nav-item').forEach(item => {
        const active = item.dataset.section === view;
        item.classList.toggle('active', active);
        item.toggleAttribute('aria-current', active);
        if (active && !skipIndicator) setIndicator(item, true);
      });
      const titles = {
        generator: ['Генератор палитры', 'Введите любой цвет и получите полную систему оттенков для вашего проекта'],
        palette: ['Палитра оттенков', 'Готовая шкала дизайн-токенов от 50 до 900'],
        contrast: ['Проверка контраста', 'Проверьте читаемость текущего цвета по стандарту WCAG'],
        history: ['История цветов', 'Выберите ранее использованный цвет или очистите список'],
        settings: ['Настройки', 'Настройте вывод палитры и сохранение истории']
      };
      document.querySelector('.header-title').textContent = titles[view][0];
      document.querySelector('.header-subtitle').textContent = titles[view][1];
      if (view === 'history') renderHistory();
      if (view === 'contrast') updateContrastView();
    }

    function restoreHistoryColor(index) {
      const entry = state.history[index];
      if (!entry) return;
      const rgb = ColorUtils.hexToRgb(entry.hex);
      if (!rgb) return;
      state.color = rgb;
      state.alpha = entry.alpha;
      updateUI('history');
      switchView('generator');
      showToast(`Восстановлен цвет ${entry.hex}`);
    }

    // ==========================================
    // Event Listeners
    // ==========================================
    function setupEvents() {
      DOM.hexInput.addEventListener('input', (e) => {
        let hex = e.target.value.trim();
        if (!hex.startsWith('#')) hex = '#' + hex;
        // Only apply full 6-digit hex values during live input to avoid
        // overwriting the user's in-progress entry with a 3-char expansion.
        if (hex.length === 7 && /^#[0-9a-f]{6}$/i.test(hex)) {
          const rgb = ColorUtils.hexToRgb(hex);
          if (rgb) {
            state.color = rgb;
            updateUI('hex');
          }
        }
      });
  
      DOM.hexInput.addEventListener('blur', (e) => {
        const rgb = ColorUtils.hexToRgb(e.target.value);
        if (rgb) {
          state.color = rgb;
          updateUI('hex');
          saveHistory();
        } else {
          e.target.value = ColorUtils.rgbToHex(state.color.r, state.color.g, state.color.b);
        }
      });
  
      // Custom color picker (HSV model)
      let pickerHue = 0;
      let pickerSat = 1;
      let pickerVal = 1;
      let isPickerOpen = false;

      function hsvToRgb(h, s, v) {
        const c = v * s;
        const hp = h / 60;
        const x = c * (1 - Math.abs(hp % 2 - 1));
        const m = v - c;
        let r, g, b;
        if (hp < 1) { r = c; g = x; b = 0; }
        else if (hp < 2) { r = x; g = c; b = 0; }
        else if (hp < 3) { r = 0; g = c; b = x; }
        else if (hp < 4) { r = 0; g = x; b = c; }
        else if (hp < 5) { r = x; g = 0; b = c; }
        else { r = c; g = 0; b = x; }
        return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
      }

      function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        const d = max - min;
        let h = 0;
        const s = max === 0 ? 0 : d / max;
        const v = max;
        if (max !== min) {
          switch (max) {
            case r: h = (g - b) / d + (g < b ? 6 : 0); break;
            case g: h = (b - r) / d + 2; break;
            case b: h = (r - g) / d + 4; break;
          }
          h *= 60;
        }
        return { h, s, v };
      }

      function drawSatBright(hue) {
        const ctx = DOM.satBrightCanvas.getContext('2d');
        const w = DOM.satBrightCanvas.width;
        const h = DOM.satBrightCanvas.height;
        const imageData = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const sat = x / w;
            const val = 1 - y / h;
            const px = hsvToRgb(hue, sat, val);
            const idx = (y * w + x) * 4;
            imageData.data[idx] = px.r;
            imageData.data[idx + 1] = px.g;
            imageData.data[idx + 2] = px.b;
            imageData.data[idx + 3] = 255;
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }

      function drawHueStrip() {
        const ctx = DOM.hueCanvas.getContext('2d');
        const w = DOM.hueCanvas.width;
        const h = DOM.hueCanvas.height;
        for (let x = 0; x < w; x++) {
          const hue = (x / w) * 360;
          const rgb = hsvToRgb(hue, 1, 1);
          ctx.fillStyle = `rgb(${rgb.r},${rgb.g},${rgb.b})`;
          ctx.fillRect(x, 0, 1, h);
        }
      }

      function updatePickerPreview() {
        const rgb = hsvToRgb(pickerHue, pickerSat, pickerVal);
        const hex = ColorUtils.rgbToHex(rgb.r, rgb.g, rgb.b);
        DOM.pickerPreviewSwatch.style.background = hex;
        DOM.pickerPreviewHex.textContent = hex;
        DOM.pickerPreviewRgb.textContent = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
        const cx = pickerSat * DOM.satBrightCanvas.width;
        const cy = (1 - pickerVal) * DOM.satBrightCanvas.height;
        DOM.pickerCrosshair.style.left = cx + 'px';
        DOM.pickerCrosshair.style.top = cy + 'px';
        DOM.pickerCrosshair.style.display = 'block';
        DOM.pickerCrosshair.style.color = pickerVal > 0.5 ? '#000' : '#fff';
        DOM.hueThumb.style.left = (pickerHue / 360 * DOM.hueCanvas.width) + 'px';
      }

      function openPicker() {
        if (isPickerOpen) return;
        const { r, g, b } = state.color;
        const hsv = rgbToHsv(r, g, b);
        pickerHue = hsv.h;
        pickerSat = hsv.s;
        pickerVal = hsv.v;
        drawSatBright(pickerHue);
        drawHueStrip();
        updatePickerPreview();
        DOM.customPicker.classList.add('open');
        isPickerOpen = true;
      }

      function closePicker() {
        DOM.customPicker.classList.remove('open');
        isPickerOpen = false;
      }

      function pickerPosFromEvent(e, el) {
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width;
        const y = (e.clientY - rect.top) / rect.height;
        return { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
      }

      function applyCurrentPickerColor() {
        const rgb = hsvToRgb(pickerHue, pickerSat, pickerVal);
        state.color = rgb;
        updateUI('picker');
        saveHistory();
      }

      DOM.pickerBtn.addEventListener('click', () => {
        if (isPickerOpen) { closePicker(); }
        else { openPicker(); }
      });

      DOM.pickerClose.addEventListener('click', closePicker);

      function onSatBrightEvent(e) {
        const p = pickerPosFromEvent(e, DOM.satBrightCanvas);
        pickerSat = p.x;
        pickerVal = 1 - p.y;
        updatePickerPreview();
        applyCurrentPickerColor();
      }

      function onHueEvent(e) {
        const p = pickerPosFromEvent(e, DOM.hueCanvas);
        pickerHue = p.x * 360;
        drawSatBright(pickerHue);
        updatePickerPreview();
        applyCurrentPickerColor();
      }

      DOM.satBrightCanvas.addEventListener('mousedown', (e) => {
        onSatBrightEvent(e);
        const onMove = (me) => { me.preventDefault(); onSatBrightEvent(me); };
        const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      DOM.hueCanvas.addEventListener('mousedown', (e) => {
        onHueEvent(e);
        const onMove = (me) => { me.preventDefault(); onHueEvent(me); };
        const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      DOM.pickerEyeBtn.addEventListener('click', () => {
        // Use EyeDropper API if available, fall back to <input type="color">
        if (window.EyeDropper) {
          const dropper = new EyeDropper();
          dropper.open().then(result => {
            const rgb = ColorUtils.hexToRgb(result.sRGBHex);
            if (rgb) {
              state.color = rgb;
              updateUI('picker');
              saveHistory();
              closePicker();
            }
          }).catch(() => {});
        } else {
          DOM.pickerEyeInput.value = ColorUtils.rgbToHex(state.color.r, state.color.g, state.color.b);
          DOM.pickerEyeInput.click();
        }
      });

      DOM.pickerPreviewSwatch.addEventListener('click', (e) => {
        const hex = DOM.pickerPreviewHex.textContent;
        navigator.clipboard.writeText(hex);
        showToast(`Скопировано: ${hex}`);
        showCopyAnimation(e);
      });

      DOM.pickerPreviewHex.addEventListener('click', (e) => {
        const hex = DOM.pickerPreviewHex.textContent;
        navigator.clipboard.writeText(hex);
        showToast(`Скопировано: ${hex}`);
        showCopyAnimation(e);
      });

      DOM.pickerEyeInput.addEventListener('input', (e) => {
        const rgb = ColorUtils.hexToRgb(e.target.value);
        if (rgb) {
          state.color = rgb;
          updateUI('picker');
          saveHistory();
          closePicker();
        }
      });

      document.addEventListener('mousedown', (e) => {
        if (!isPickerOpen) return;
        if (DOM.customPicker.contains(e.target) || DOM.pickerBtn.contains(e.target)) return;
        closePicker();
      });

      // Close on Escape
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isPickerOpen) closePicker();
      });
  
      ['r', 'g', 'b'].forEach(channel => {
        DOM[`${channel}Slider`].addEventListener('input', () => {
          state.color = {
            r: +DOM.rSlider.value,
            g: +DOM.gSlider.value,
            b: +DOM.bSlider.value
          };
          updateUI('rgb');
        });
      });
  
      ['c', 'm', 'y', 'k'].forEach(channel => {
        DOM[`${channel}Slider`].addEventListener('input', () => {
          const rgb = ColorUtils.cmykToRgb(
            +DOM.cSlider.value, +DOM.mSlider.value,
            +DOM.ySlider.value, +DOM.kSlider.value
          );
          state.color = rgb;
          updateUI('cmyk');
        });
      });
  
      DOM.alphaSlider.addEventListener('input', () => {
        state.alpha = +DOM.alphaSlider.value;
        updateUI('alpha');
      });
  
      document.getElementById('randomBtn').addEventListener('click', (e) => {
        state.color = {
          r: Math.floor(Math.random() * 256),
          g: Math.floor(Math.random() * 256),
          b: Math.floor(Math.random() * 256)
        };
        state.alpha = 100;
        updateUI('random');
        saveHistory();
        showConfetti(state.color, e.clientX, e.clientY);
      });
  
      document.getElementById('copyAllBtn').addEventListener('click', () => {
        if (!state.palette) return;
        const text = Object.entries(state.palette.scale)
          .map(([k, v]) => `${k}: ${ColorUtils.rgbToHex(v.r, v.g, v.b)}`)
          .join('\n');
        copyText(text);
      });
  
      document.querySelectorAll('.export-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const format = btn.dataset.format;
          if (Exports[format]) Exports[format]();
        });
      });
  
      const updateContrastBg = (value) => {
        let hex = (value || '').trim();
        if (!hex.startsWith('#')) hex = '#' + hex;
        if (hex.length === 7 && /^#[0-9a-f]{6}$/i.test(hex) && ColorUtils.hexToRgb(hex)) {
          state.contrastBackground = hex.toUpperCase();
          updateContrastView();
        }
      };

      DOM.contrastBgInput.addEventListener('input', (event) => {
        // Only accept fully typed 6-digit HEX so the user can edit freely.
        const hex = event.target.value.trim();
        if (hex.length === 7 && /^#[0-9a-f]{6}$/i.test(hex)) {
          updateContrastBg(hex);
        }
      });

      DOM.contrastBgInput.addEventListener('blur', (event) => {
        updateContrastBg(event.target.value);
        event.target.value = state.contrastBackground;
      });

      DOM.contrastBgPicker.addEventListener('input', (event) => {
        state.contrastBackground = event.target.value.toUpperCase();
        updateContrastView();
      });

      document.getElementById('swapContrastBtn').addEventListener('click', () => {
        const currentHex = ColorUtils.rgbToHex(state.color.r, state.color.g, state.color.b);
        const background = ColorUtils.hexToRgb(state.contrastBackground);
        if (!background) return;
        state.color = background;
        state.contrastBackground = currentHex;
        updateUI('contrast');
        saveHistory();
      });

      document.getElementById('clearHistoryBtn').addEventListener('click', () => {
        state.history = [];
        localStorage.removeItem('sila-color-history');
        renderHistory();
        showToast('История очищена');
      });

      DOM.historyContainer.addEventListener('click', (event) => {
        const button = event.target.closest('[data-history-index]');
        if (button) restoreHistoryColor(+button.dataset.historyIndex);
      });

      [DOM.showExtendedPalettes, DOM.saveHistory, DOM.showHexCodes].forEach(control => {
        control.checked = state.settings[control.id];
        control.addEventListener('change', () => {
          state.settings[control.id] = control.checked;
          localStorage.setItem('sila-color-settings', JSON.stringify(state.settings));
          generatePalette();
          if (!control.checked && control.id === 'saveHistory') showToast('Сохранение истории выключено');
        });
      });

      document.querySelectorAll('.collapse-header').forEach(header => {
        const target = document.getElementById(header.dataset.target);
        const key = 'sila-collapse-' + header.dataset.target;
        const saved = loadStoredJson(key, true);
        header.setAttribute('aria-expanded', saved);
        if (!saved) target.classList.add('collapsed');

        header.addEventListener('click', () => {
          const expanded = header.getAttribute('aria-expanded') === 'true';
          header.setAttribute('aria-expanded', !expanded);
          target.classList.toggle('collapsed');
          try { localStorage.setItem(key, JSON.stringify(!expanded)); } catch {}
        });
      });

      const indicator = document.getElementById('navIndicator');

      function setIndicator(item, instant) {
        if (!item) { indicator.classList.remove('visible'); return; }
        const nav = item.parentElement;
        const itemTop = item.offsetTop;
        const itemH = item.offsetHeight;
        const indH = Math.min(itemH * 0.55, 20);
        indicator.style.top = (itemTop + (itemH - indH) / 2) + 'px';
        indicator.style.height = indH + 'px';
        indicator.style.transition = instant ? 'none' : 'top 0.25s cubic-bezier(0.4,0,0.2,1), height 0.2s cubic-bezier(0.4,0,0.2,1)';
        indicator.classList.add('visible');
      }

      // Init indicator position
      const firstActive = document.querySelector('.nav-item.active');
      if (firstActive) setIndicator(firstActive, true);

      document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', () => {
          if (item.classList.contains('active')) return;
          // Shrink
          indicator.style.transition = 'height 0.15s cubic-bezier(0.4,0,0.2,1)';
          indicator.style.height = '4px';
          // After shrink, move to new item
          setTimeout(() => {
            const itemH = item.offsetHeight;
            const indH = Math.min(itemH * 0.55, 20);
            indicator.style.transition = 'top 0.25s cubic-bezier(0.4,0,0.2,1), height 0.2s cubic-bezier(0.4,0,0.2,1)';
            const nav = item.parentElement;
            const itemTop = item.offsetTop;
            indicator.style.top = (itemTop + (itemH - indH) / 2) + 'px';
            indicator.style.height = indH + 'px';
            // Update active class after move starts
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            item.setAttribute('aria-current', 'page');
            switchView(item.dataset.section, true);
          }, 150);
        });
      });
    }
  
    function copyText(text) {
      navigator.clipboard.writeText(text).then(() => {
        showToast(`Скопировано: ${text}`);
      }).catch(() => {
        showToast('Не удалось скопировать');
      });
    }

    function copyColor(text, event) {
      copyText(text);
      showCopyAnimation(event);
    }

    function showCopyAnimation(event, fallbackRect) {
      const icon = document.createElement('span');
      icon.className = 'float-copy-icon';
      icon.textContent = '📄';
      const x = event ? event.clientX : (fallbackRect ? fallbackRect.left + fallbackRect.width / 2 : window.innerWidth / 2);
      const y = event ? event.clientY : (fallbackRect ? fallbackRect.top : window.innerHeight / 2);
      const dx = (Math.random() - 0.5) * 120;
      const dy = -(100 + Math.random() * 80);
      const angle = (Math.random() - 0.5) * 30;
      icon.style.left = x + 'px';
      icon.style.top = y + 'px';
      document.body.appendChild(icon);
      icon.animate([
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${dx}px, ${dy}px) rotate(${angle}deg)`, opacity: 0 }
      ], {
        duration: 1500,
        easing: 'ease-out',
        fill: 'forwards'
      });
      setTimeout(() => icon.remove(), 1600);
    }

    function showConfetti(color, x, y) {
      const particles = 24;
      for (let i = 0; i < particles; i++) {
        const el = document.createElement('span');
        const isStar = i % 2 === 0;
        el.className = 'confetti-particle';
        el.textContent = isStar ? '✦' : '';
        const size = 4 + Math.random() * 8;
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 120;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist - 30;
        const rot = (Math.random() - 0.5) * 360;
        const opacity = 0.5 + Math.random() * 0.5;
        el.style.cssText = `
          left:${x}px; top:${y}px;
          width:${isStar ? 'auto' : size + 'px'};
          height:${isStar ? 'auto' : size + 'px'};
          background:${isStar ? 'none' : `rgba(${color.r},${color.g},${color.b},${opacity})`};
          color:${isStar ? `rgba(${color.r},${color.g},${color.b},${opacity})` : 'transparent'};
          font-size:${12 + Math.random() * 10}px;
          border-radius:${isStar ? '0' : '50%'};
          position:fixed; pointer-events:none; z-index:999;
          transform:translate(-50%,-50%);
        `;
        document.body.appendChild(el);
        el.animate([
          { transform: `translate(-50%,-50%) translate(0,0) rotate(0deg)`, opacity: 1 },
          { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${rot}deg)`, opacity: 0 }
        ], {
          duration: 1000 + Math.random() * 500,
          easing: 'ease-out',
          fill: 'forwards'
        });
        setTimeout(() => el.remove(), 1600);
      }
    }

    function copyFormat(card, event) {
      const text = card.querySelector('.format-value').textContent;
      copyText(text);
      card.classList.remove('copied');
      void card.offsetWidth;
      card.classList.add('copied');
      setTimeout(() => card.classList.remove('copied'), 500);
      showCopyAnimation(event, card.getBoundingClientRect());
    }
  
    // ==========================================
    // Public API
    // ==========================================
    window.SILA = {
      copyColor: copyColor,
      copyText: copyText,
      copyFormat: copyFormat,
      getState: () => state,
      getColorUtils: () => ColorUtils,
      getContrastUtils: () => ContrastUtils
    };
  
    // ==========================================
    // Init
    // ==========================================
    setupEvents();
    updateUI('init');
  
  })();