export const loadingSvg = `<svg viewBox="-20 0 100 100" 
     style="display: inline-block; width: 1em; height: 1em; vertical-align: middle;">
  <circle fill="#209CEE" stroke="none" cx="6" cy="50" r="6">
    <animateTransform attributeName="transform" dur="1s" type="translate" values="0 15 ; 0 -15; 0 15" repeatCount="indefinite" begin="0.1"/>
  </circle>
  <circle fill="#209CEE" stroke="none" cx="30" cy="50" r="6">
    <animateTransform attributeName="transform" dur="1s" type="translate" values="0 10 ; 0 -10; 0 10" repeatCount="indefinite" begin="0.2"/>
  </circle>
  <circle fill="#209CEE" stroke="none" cx="54" cy="50" r="6">
    <animateTransform attributeName="transform" dur="1s" type="translate" values="0 5 ; 0 -5; 0 5" repeatCount="indefinite" begin="0.3"/>
  </circle>
</svg>
`;

function createSVGElement(tag, attributes) {
  const svgNS = "http://www.w3.org/2000/svg";
  const el = document.createElementNS(svgNS, tag);
  for (const key in attributes) {
    el.setAttribute(key, attributes[key]);
  }
  return el;
}

/**
 * 创建loding动画
 * @returns
 */
export function createLoadingSVG() {
  const svg = createSVGElement("svg", {
    viewBox: "-20 0 100 100",
    style:
      "display: inline-block; width: 1em; height: 1em; vertical-align: middle;",
  });

  const circleData = [
    { cx: "6", begin: "0.1", values: "0 15 ; 0 -15; 0 15" },
    { cx: "30", begin: "0.2", values: "0 10 ; 0 -10; 0 10" },
    { cx: "54", begin: "0.3", values: "0 5 ; 0 -5; 0 5" },
  ];

  circleData.forEach((data) => {
    const circle = createSVGElement("circle", {
      fill: "#209CEE",
      stroke: "none",
      cx: data.cx,
      cy: "50",
      r: "6",
    });
    const animation = createSVGElement("animateTransform", {
      attributeName: "transform",
      dur: "1s",
      type: "translate",
      values: data.values,
      repeatCount: "indefinite",
      begin: data.begin,
    });
    circle.appendChild(animation);
    svg.appendChild(circle);
  });

  return svg;
}

/**
 * 创建 TBE 品牌图标（播放器控制栏 & 侧边栏通用）
 * 现代圆角琥珀徽章 + 双语字幕双线意象，端正清晰
 */
export function createLogoSVG({
  width = "24",
  height = "24",
  viewBox = "0 0 32 32",
  isSelected = false,
} = {}) {
  const gradId = `tbeLogoGrad_${isSelected ? "on" : "off"}`;
  const svg = createSVGElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width,
    height,
    viewBox,
    version: "1.1",
    style: "display: block; overflow: visible;",
  });

  const defs = createSVGElement("defs");
  const linearGradient = createSVGElement("linearGradient", {
    id: gradId,
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: "100%",
  });
  linearGradient.appendChild(
    createSVGElement("stop", { offset: "0%", "stop-color": "#ff8a1e" })
  );
  linearGradient.appendChild(
    createSVGElement("stop", { offset: "100%", "stop-color": "#ea580c" })
  );
  defs.appendChild(linearGradient);
  svg.appendChild(defs);

  // 选中态外环微光
  if (isSelected) {
    svg.appendChild(
      createSVGElement("rect", {
        x: "1",
        y: "1",
        width: "30",
        height: "30",
        rx: "9",
        fill: "none",
        stroke: "#fbbf24",
        "stroke-width": "1.6",
        "stroke-opacity": "0.9",
      })
    );
  }

  // 主体端正圆角徽章
  svg.appendChild(
    createSVGElement("rect", {
      x: "3",
      y: "3",
      width: "26",
      height: "26",
      rx: "7.5",
      fill: `url(#${gradId})`,
    })
  );

  // 顶部细腻玻璃高光
  svg.appendChild(
    createSVGElement("rect", {
      x: "3.75",
      y: "3.75",
      width: "24.5",
      height: "24.5",
      rx: "6.8",
      fill: "none",
      stroke: "rgba(255,255,255,0.28)",
      "stroke-width": "1",
    })
  );

  // 清晰 TBE 字标
  const text = createSVGElement("text", {
    x: "16",
    y: "15.2",
    "font-family": "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
    "font-size": "9.2",
    "font-weight": "800",
    "letter-spacing": "-0.3",
    fill: "#ffffff",
    "text-anchor": "middle",
    "dominant-baseline": "middle",
  });
  text.textContent = "TBE";
  svg.appendChild(text);

  // 底部双语字幕双横线装饰意象
  svg.appendChild(
    createSVGElement("rect", {
      x: "8.5",
      y: "21.2",
      width: "15",
      height: "1.8",
      rx: "0.9",
      fill: "rgba(255,255,255,0.92)",
    })
  );
  svg.appendChild(
    createSVGElement("rect", {
      x: "11",
      y: "24.2",
      width: "10",
      height: "1.6",
      rx: "0.8",
      fill: "rgba(254,243,199,0.82)",
    })
  );

  return svg;
}

export function createBrandMarkSVG({ size = 20 } = {}) {
  return createLogoSVG({ width: String(size), height: String(size) });
}

export function createSettingsSVG({ width = "18", height = "18" } = {}) {
  const svg = createSVGElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width,
    height,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  const circle = createSVGElement("circle", { cx: "12", cy: "12", r: "3" });
  const path = createSVGElement("path", {
    d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z",
  });

  svg.appendChild(circle);
  svg.appendChild(path);
  return svg;
}

export function createImportSVG({
  width = "18",
  height = "18",
  color = "currentColor",
} = {}) {
  const svg = createSVGElement("svg", {
    xmlns: "http://www.w3.org/2000/svg",
    width,
    height,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    "stroke-width": "2.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  const path1 = createSVGElement("path", {
    d: "M12 17V3m0 0L8 7m4-4l4 4"
  });
  const path2 = createSVGElement("path", {
    d: "M20 17v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2"
  });

  svg.appendChild(path1);
  svg.appendChild(path2);
  return svg;
}

