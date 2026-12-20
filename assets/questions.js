/* 计算机图形学完整题库汇总（合并 QUESTIONS_PART1 与 QUESTIONS_PART2）与全真模拟卷 */
const QUESTIONS = [
  ...(typeof QUESTIONS_PART1 !== 'undefined' ? QUESTIONS_PART1 : []),
  ...(typeof QUESTIONS_PART2 !== 'undefined' ? QUESTIONS_PART2 : [])
];

/* 三套零重题 100 分全真模拟考卷：每套均完整覆盖全部 6 章、7 大考点与 3 类题型 */
const EXAM_PAPERS = [
  {
    id: 'paperA',
    name: 'A 卷 · 期末必考核心预测卷',
    desc: '直击课堂最高频必考点：渲染管线、Bresenham、2D 变换与透视投影、填充取正取反、Cohen-Sutherland、三角形图元、Lambert 漫反射、雾气原理与 de Boor-Cox 手算。',
    items: [
      { id: 'G1-1', points: 10 },
      { id: 'G3-1', points: 8 },
      { id: 'G4-1', points: 8 },
      { id: 'G5-5', points: 10 },
      { id: 'G2-2', points: 10 },
      { id: 'G2-6', points: 10 },
      { id: 'G5-2', points: 10 },
      { id: 'G6-2', points: 12 },
      { id: 'G1-5', points: 10 },
      { id: 'G3-4', points: 12 }
    ]
  },
  {
    id: 'paperB',
    name: 'B 卷 · 经典真题与计算进阶卷',
    desc: '与 A 卷零重题：覆盖管线辨析、LookAt 观察矩阵、扫描线 ET/AET、Sutherland-Hodgman、三角形网格存储与带宽、Lambert 视线无关性、三模型雾化计算与三次 B 样条矩阵。',
    items: [
      { id: 'G1-2', points: 8 },
      { id: 'G2-5', points: 8 },
      { id: 'G5-1', points: 10 },
      { id: 'G6-1', points: 8 },
      { id: 'G2-4', points: 10 },
      { id: 'G4-2', points: 10 },
      { id: 'G5-6', points: 12 },
      { id: 'G6-3', points: 10 },
      { id: 'G3-3', points: 12 },
      { id: 'G3-6', points: 12 }
    ]
  },
  {
    id: 'paperC',
    name: 'C 卷 · 综合构造与查漏补缺卷',
    desc: '与 A/B 卷零重题：攻克 3D 绕任意轴变换、Liang-Barsky 裁剪、CSG 正则布尔树与 B-Rep、Phong/Blinn-Phong 对比、Alpha 混合与阴影映射、节点重数退化及 B 样条张量积曲面。',
    items: [
      { id: 'G1-3', points: 8 },
      { id: 'G3-2', points: 8 },
      { id: 'G5-4', points: 8 },
      { id: 'G6-4', points: 10 },
      { id: 'G2-3', points: 12 },
      { id: 'G3-5', points: 10 },
      { id: 'G5-3', points: 12 },
      { id: 'G4-4', points: 12 },
      { id: 'G5-7', points: 10 },
      { id: 'G6-5', points: 10 }
    ]
  }
];

const EXAM_PAPER = EXAM_PAPERS[0].items;
