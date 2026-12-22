import { podPages, type PodView } from '@/content/ship-pod';
import {
  motorHistoryPages,
  type MotorHistoryPage,
} from '@/content/motor-history';

export type Topic = { title: string; description: string };
export type LoadCharacteristicKind =
  | 'resistive-constant-torque'
  | 'potential-constant-torque'
  | 'fan'
  | 'constant-power';
export type TeacherProfile = {
  name: string;
  role: string;
  details: Topic[];
};
export type Chapter = {
  id: string;
  title: string;
  english: string;
  category: string;
  question: string;
  objectives: string[];
  topics: Topic[];
  teachers?: TeacherProfile[];
};
export const chapters: Chapter[] = [
  {
    id: 'introduction',
    title: '绪论',
    english: 'INTRODUCTION',
    category: '课程基础',
    question: '电能如何转化为我们需要的运动？',
    teachers: [
      {
        name: '王彤',
        role: '《电机与拖动》授课教师',
        details: [
          {
            title: '学历',
            description: '2019 年，浙江大学电气工程博士（电机与电器）毕业',
          },
          {
            title: '经历',
            description:
              '2019—2023 年，美的威灵（上海）电机技术有限公司，MVD&LVD研究室软件组长',
          },
          { title: '方向', description: '电机设计、电机驱动器、电机控制算法' },
          {
            title: '联系',
            description:
              '电话：18758566499\n邮箱：wangtong@hzcu.edu.cn\n办公地点：理工 5 楼 A 座 409-3',
          },
        ],
      },
      {
        name: '王雪洁',
        role: '电气系主任 · 电气系专任教师',
        details: [
          {
            title: '职务',
            description:
              '浙大城市学院信息与电气工程学院电气系主任，同时担任学院课程思政建设中心主任',
          },
          {
            title: '经历',
            description: '2003 年入职浙大城市学院，已在教育教学一线耕耘30余年',
          },
          {
            title: '课程',
            description:
              '国家级一流课程《电机与拖动》负责人，国家级一流专业自动化建设的核心成员',
          },
          {
            title: '荣誉',
            description:
              '杭州市教学名师、杭州市教育系统优秀教师、浙大城市学院首届胡建雄奖教金杰出教学奖、“我最喜爱的老师”、优秀共产党员等',
          },
        ],
      },
    ],
    objectives: [
      '认识电机与电力拖动系统',
      '建立能量转换的整体视角',
      '了解本课程的知识结构',
    ],
    topics: [
      {
        title: '课程考核与学习要求',
        description: '平时作业、课堂练习、实验与期末考试',
      },
      {
        title: '电机应用与电动化',
        description: '新能源汽车、分布式电推进、吊舱推进与舰船综合电力系统',
      },
      {
        title: '电机的四大优势',
        description: '环保、应用便捷、高性能与适应性强',
      },
      {
        title: '电机的发展历史',
        description: '从电磁原理发现到实用电机、三相系统与现代电驱',
      },
    ],
  },
  {
    id: 'magnetic-circuits',
    title: '磁路',
    english: 'MAGNETIC CIRCUITS',
    category: '课程基础',
    question: '电流怎样建立磁场，铁心、气隙与交流励磁又会带来什么变化？',
    objectives: [
      '从电磁规律认识 H、B、Φ 与磁导率，解释铁心作用和磁饱和',
      '用磁通势、磁阻与磁路定律计算磁通，分析气隙对励磁的影响',
      '理解交流感应电动势、磁滞与涡流损耗，解释硅钢片叠片降损',
    ],
    topics: [
      {
        title: '电与磁的基本规律',
        description: '麦克斯韦四条规则；电流建立磁场，认识 H、B、Φ 与磁导率',
      },
      {
        title: '铁心与磁饱和',
        description: '铁心为什么导磁；磁畴、B-H 曲线与饱和边界',
      },
      {
        title: '磁路计算与气隙',
        description: '磁通势、磁阻、磁路欧姆定律与 KCL / KVL；气隙的励磁需求',
      },
      {
        title: '交流磁路与叠片降损',
        description: '感应电动势与 U/f；磁滞、涡流铁耗和硅钢片叠片',
      },
    ],
  },
  {
    id: 'dc-machines',
    title: '直流电机理论',
    english: 'DC MACHINES',
    category: '直流电机',
    question: '直流电机怎样实现发电与电动运行？',
    objectives: [
      '认识直流电机的结构和工作原理',
      '建立电动势与转矩的基本关系',
      '分析直流电机的运行特性',
    ],
    topics: [
      { title: '结构与工作原理', description: '磁极、电枢、换向器与电刷' },
      { title: '磁场与电枢反应', description: '励磁方式及负载磁场的变化' },
      { title: '基本方程', description: '电动势、转矩与功率平衡' },
      { title: '运行特性', description: '发电机与电动机的外部特性' },
    ],
  },
  {
    id: 'dc-drives',
    title: '直流电机的电力拖动',
    english: 'DC ELECTRIC DRIVES',
    category: '直流电机',
    question: '如何让直流电动机按要求起动、调速和制动？',
    objectives: [
      '理解机械特性与稳定运行条件',
      '掌握起动和制动的基本方法',
      '比较不同调速方式的特点',
    ],
    topics: [
      { title: '拖动系统动力学', description: '运动方程与负载机械特性' },
      {
        title: '机械特性与运行点',
        description: '固有特性、人为特性与稳定运行',
      },
      { title: '起动与制动', description: '起动电流限制及典型制动方式' },
      { title: '调速与过渡过程', description: '调压、弱磁与电枢串电阻调速' },
    ],
  },
  {
    id: 'transformers',
    title: '变压器',
    english: 'TRANSFORMERS',
    category: '交流电机',
    question: '静止的电磁装置如何改变电压并传递能量？',
    objectives: [
      '理解变压器的电磁工作原理',
      '掌握等效电路与参数测定方法',
      '分析负载运行与性能指标',
    ],
    topics: [
      { title: '结构与基本原理', description: '铁芯、绕组与电磁感应' },
      { title: '运行分析与等效电路', description: '空载、负载及参数折算' },
      { title: '试验与运行性能', description: '空载试验、短路试验与效率' },
      { title: '三相变压器', description: '联结组别与并联运行条件' },
    ],
  },
  {
    id: 'induction-machines',
    title: '异步电机理论',
    english: 'INDUCTION MACHINES',
    category: '交流电机',
    question: '旋转磁场怎样带动转子旋转？',
    objectives: [
      '理解旋转磁场与转差率',
      '建立异步电机的等效电路',
      '分析电磁转矩与工作特性',
    ],
    topics: [
      { title: '结构与旋转磁场', description: '三相绕组与旋转磁场的形成' },
      { title: '工作原理与转差率', description: '转子感应电流与电磁转矩' },
      { title: '等效电路与功率', description: '参数折算、功率传递与损耗' },
      { title: '转矩与工作特性', description: '转矩关系及额定运行性能' },
    ],
  },
  {
    id: 'induction-drives',
    title: '异步电机的电力拖动',
    english: 'INDUCTION MOTOR DRIVES',
    category: '交流电机',
    question: '如何实现异步电动机的可控运行？',
    objectives: [
      '分析异步电动机的机械特性',
      '掌握典型起动与制动方式',
      '理解异步电动机的调速方法',
    ],
    topics: [
      { title: '机械特性', description: '固有机械特性与参数变化的影响' },
      { title: '起动方法', description: '直接起动、降压起动与转子串电阻' },
      { title: '制动运行', description: '能耗制动、反接制动与回馈制动' },
      { title: '调速方法', description: '变频、变极与变转差率调速' },
    ],
  },
];
export const appendixChapter: Chapter = {
  id: 'appendices',
  title: '附页',
  english: 'SUPPLEMENTARY READING',
  category: '附页',
  question: '通过交互图解，进一步认识变压器的结构、能量传递与电气隔离。',
  objectives: [],
  topics: [
    {
      title: '高频电源变压器的结构与工作原理',
      description:
        '拆解 Pulse P666 系列：从磁芯、绕组到反激与正激，读懂开关电源变压器。',
    },
    {
      title: '隔离变压器：电是怎么过去的？',
      description:
        '用交互图解认识电气隔离、磁耦合、触电回路与寄生电容带来的隔离边界。',
    },
  ],
};

export type Slide =
  | { id: string; kind: 'home'; title: string }
  | {
      id: string;
      kind: 'motor-history';
      title: string;
      chapterId: string;
      page: MotorHistoryPage;
    }
  | {
      id: string;
      kind: 'motor-advantage';
      title: string;
      chapterId: string;
      advantage: 'environment' | 'convenience' | 'performance' | 'adaptability';
    }
  | {
      id: string;
      kind: 'ev';
      title: string;
      chapterId: string;
      page:
        | 'bev'
        | 'hev'
        | 'phev'
        | 'erev'
        | 'fcev'
        | 'principle'
        | 'compare'
        | 'memory';
    }
  | {
      id: string;
      kind: 'pod';
      title: string;
      chapterId: string;
      view: PodView;
    }
  | {
      id: string;
      kind: 'chapter' | 'teachers' | 'outline';
      title: string;
      chapterId: string;
    }
  | {
      id: string;
      kind: 'content';
      title: string;
      chapterId: string;
      lead: string;
      points: Topic[];
      explainer?: 'distributed-propulsion';
      links?: {
        title: string;
        url: string;
        kind: 'video' | 'reference';
      }[];
      note?: string;
    }
  | {
      id: string;
      kind: 'video';
      title: string;
      chapterId: string;
      eyebrow: { label: string; topic: string };
      lead: string;
      videoTitle: string;
      videoUrl: string;
      externalUrl: string;
    }
  | {
      id: string;
      kind: 'question';
      title: string;
      chapterId: string;
      prompt: string;
    }
  | {
      id: string;
      kind: 'embed';
      title: string;
      chapterId: string;
      embedUrl: string;
    }
  | {
      id: string;
      kind: 'trend';
      title: string;
      chapterId: string;
    }
  | {
      id: string;
      kind: 'load-characteristic';
      title: string;
      chapterId: string;
      load: LoadCharacteristicKind;
    }
  | {
      id: string;
      kind: 'load-characteristic-summary';
      title: string;
      chapterId: string;
    }
  | {
      id: string;
      kind:
        | 'speed-control'
        | 'constant-power-stability'
        | 'induction-stability'
        | 'voltage-speed-control'
        | 'field-speed-control';
      title: string;
      chapterId: string;
    }
  | {
      id: string;
      kind:
        | 'speed-control-summary'
        | 'voltage-speed-control-summary'
        | 'induction-speed-control-summary'
        | 'field-speed-control-summary';
      title: string;
      chapterId: string;
    }
  | {
      id: string;
      kind: 'assessment';
      title: string;
      chapterId: string;
      rows: {
        stage: string;
        requirement: string;
        weight: string;
      }[];
      platform: {
        webUrl: string;
        appName: string;
        firstPassword: string;
        loginGuide: string;
        courseGuide: string;
        returningGuide: string;
      };
    };
// IDs are stable URL fragments. Keep each chapter's pages together.
export const slides: Slide[] = [
  { id: 'home', kind: 'home', title: '课程封面' },
  ...chapters.flatMap((chapter): Slide[] => {
    const chapterSlides: Slide[] = [
      {
        id: chapter.id,
        kind: 'chapter',
        title: chapter.title,
        chapterId: chapter.id,
      },
    ];

    if (chapter.id === 'introduction') {
      chapterSlides.push(
        {
          id: 'introduction-teachers',
          kind: 'teachers',
          title: '教师简介',
          chapterId: chapter.id,
        },
        {
          id: 'introduction-outline',
          kind: 'outline',
          title: '本章内容',
          chapterId: chapter.id,
        },
        {
          id: 'introduction-assessment',
          kind: 'assessment',
          title: '课程考核方案',
          chapterId: chapter.id,
          rows: [
            {
              stage: '平时作业',
              requirement: '智慧树平台在线学习',
              weight: '15%',
            },
            {
              stage: '课堂练习',
              requirement: '随堂小练习',
              weight: '15%',
            },
            {
              stage: '实验成绩',
              requirement:
                '实验表现 + 实验报告，重点考察实践动手能力和解决实际问题能力',
              weight: '30%',
            },
            {
              stage: '期末考试',
              requirement:
                '闭卷；卷面 50 分为基准分。50 分及以上计算平时成绩；50 分以下只算卷面成绩，根据评分标准进行评分',
              weight: '40%',
            },
            { stage: '合计', requirement: '—', weight: '100%' },
          ],
          platform: {
            webUrl: 'https://www.zhihuishu.com',
            appName: '知到',
            firstPassword: 'Zhihuishu@学号后六位',
            loginGuide: '使用学号 + 密码直接登录，无需注册',
            courseGuide:
              '登录成功后，学习频道会弹出课程；点击确认课程即可加入学习。考试在“作业考试”栏目查看。',
            returningGuide:
              '若之前已登录平台并修改过密码，请使用手机号或学号及修改后的密码登录，即可看到弹出的已导入课程；账号一直处于登录状态的，请退出后重新登录，待课程弹出后加入学习。',
          },
        },
        {
          id: 'introduction-electric-everywhere',
          kind: 'video',
          title: '电机无处不在',
          chapterId: chapter.id,
          eyebrow: { label: 'INTRODUCTION', topic: '为什么要学习电机？' },
          lead: '电机在当今生产、生活等经济活动中极其重要、不可或缺，并仍在以非常快的速度取代其他原动机。',
          videoTitle: '如果这个世界上没有电，所有东西都烧油',
          videoUrl:
            'https://player.bilibili.com/player.html?isOutside=true&bvid=BV1GN4y1Q75T&p=1&high_quality=1&danmaku=0',
          externalUrl: 'https://www.bilibili.com/video/BV1GN4y1Q75T/',
        },
        {
          id: 'introduction-opening-question',
          kind: 'question',
          title: '课堂思考',
          chapterId: chapter.id,
          prompt:
            '大家能不能举出当下现实存在的任何一个可以动但是不使用电机的东西？',
        },
        {
          id: 'introduction-electrification-trend',
          kind: 'trend',
          title: '电动化浪潮',
          chapterId: chapter.id,
        },
        ...(
          [
            ['principle', '新能源汽车：共同原理'],
            ['bev', '纯电动汽车'],
            ['hev', '混合动力汽车'],
            ['phev', '插电式混合动力汽车'],
            ['erev', '增程式电动汽车'],
            ['fcev', '氢燃料电池汽车'],
            ['compare', '新能源汽车：路线对比'],
            ['memory', '新能源汽车：五句话记忆'],
          ] as const
        ).map(
          ([page, title]): Slide => ({
            id: 'introduction-ev-' + page,
            kind: 'ev',
            title,
            chapterId: chapter.id,
            page,
          }),
        ),

        {
          id: 'introduction-distributed-electric-propulsion',
          kind: 'content',
          title: '电机上天：分布式电推进',
          chapterId: chapter.id,
          lead: '像给机翼装一排小风扇：螺旋桨不仅提供推力，还让吹出的风帮助机翼产生升力。',
          explainer: 'distributed-propulsion',
          points: [
            {
              title: '一块电池',
              description: '像插线板一样，把电送给机翼上的许多小电机。',
            },
            {
              title: '大家一起吹',
              description: '小螺旋桨把气流加速，机翼慢慢飞也托得住飞机。',
            },
            {
              title: '只留两个大桨',
              description: '小桨停转并折叠；窄机翼阻力小，飞得更省电。',
            },
            {
              title: '少一个也能干活',
              description:
                '其余电机还能继续推；但电池、母线和软件也要有隔离与备份。',
            },
          ],
          links: [
            {
              title: '分布式电推进系统简述',
              url: 'https://www.bilibili.com/video/BV1RH4y1q7yd/',
              kind: 'video',
            },
            {
              title: 'NASA X57 分布式电推进飞行器',
              url: 'https://www.bilibili.com/video/BV1hK4y197uE/',
              kind: 'video',
            },
            {
              title: 'NASA X-57 官方资料',
              url: 'https://www.nasa.gov/x-57-maxwell/',
              kind: 'reference',
            },
          ],
          note: '工程边界：冗余依赖供电隔离与控制备份，电池重量和散热仍是难题。X-57 为全电研究方案，项目于 2024 年首飞前结束，不能把设计目标当作飞行实测结果。',
        },
        ...podPages.map(
          (page): Slide => ({
            ...page,
            kind: 'pod',
            chapterId: chapter.id,
          }),
        ),
        {
          id: 'introduction-ship-integrated-power',
          kind: 'embed',
          title: '舰船综合电力系统 ELI5',
          chapterId: chapter.id,
          embedUrl: '/ship-power-eli5.html',
        },
      );
    }

    if (chapter.id !== 'introduction') {
      chapterSlides.push({
        id: `${chapter.id}-outline`,
        kind: 'outline',
        title: '本章内容',
        chapterId: chapter.id,
      });
    }

    if (chapter.id === 'dc-drives') {
      chapterSlides.push({
        id: 'dc-drives-mechanical-equation',
        kind: 'embed',
        title: '机械特性方程与硬度',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-mechanical-equation.html',
      });
      chapterSlides.push({
        id: 'dc-drives-natural-artificial-characteristics',
        kind: 'embed',
        title: '固有特性与人为特性',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-natural-artificial-characteristics.html',
      });
      chapterSlides.push({
        id: 'dc-drives-mechanical-characteristic',
        kind: 'embed',
        title: '人为机械特性：调压、串电阻与弱磁',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-drive-mechanical-characteristic.html',
      });
      chapterSlides.push({
        id: 'dc-drives-natural-characteristic-example',
        kind: 'embed',
        title: '例 8.1.1：固有机械特性、斜率与硬度',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-natural-characteristic-example.html',
      });
      chapterSlides.push({
        id: 'dc-drives-starting',
        kind: 'embed',
        title: '他励直流电动机的启动',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-starting.html',
      });
      chapterSlides.push({
        id: 'dc-drives-resistance-starting',
        kind: 'embed',
        title: '串电阻启动：无级启动与有级启动',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-resistance-starting.html',
      });
      chapterSlides.push({
        id: 'dc-drives-stepped-starting',
        kind: 'embed',
        title: '有级启动的原理：电路与机械特性联动',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-stepped-starting.html',
      });
      chapterSlides.push({
        id: 'dc-drives-starting-resistance-method',
        kind: 'embed',
        title: '分级启动电阻：计算流程与公式依据',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-starting-resistance-method.html',
      });
      chapterSlides.push({
        id: 'dc-drives-starting-resistance-example',
        kind: 'embed',
        title: '分级启动电阻：四级计算示例',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-starting-resistance-example.html',
      });
      chapterSlides.push({
        id: 'dc-drives-starting-example-current',
        kind: 'embed',
        title: '例 8.2.1：电枢串电阻起动计算',
        chapterId: chapter.id,
        embedUrl: '/dc-motor-starting-example-current.html',
      });
      const loadSlides: Array<[LoadCharacteristicKind, string]> = [
        ['resistive-constant-torque', '实际生产负载：反抗性恒转矩'],
        ['potential-constant-torque', '实际生产负载：位能性恒转矩'],
        ['fan', '实际生产负载：通风机类'],
        ['constant-power', '实际生产负载：恒功率'],
      ];
      chapterSlides.push(
        ...loadSlides.map(
          ([load, title]): Slide => ({
            id: `dc-drives-load-${load}`,
            kind: 'load-characteristic',
            title,
            chapterId: chapter.id,
            load,
          }),
        ),
      );
      chapterSlides.push(
        {
          id: 'dc-drives-resistance-speed-control',
          kind: 'speed-control',
          title: '调节电阻：三种负载下的调速原理',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-constant-power-stability',
          kind: 'constant-power-stability',
          title: '恒功率负载：稳定与不稳定工作点',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-speed-control-summary',
          kind: 'speed-control-summary',
          title: '调速特性六项指标',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-speed-control-example',
          kind: 'embed',
          title: '例 8.3.1：通风机负载串电阻调速',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-speed-control-example.html',
        },
        {
          id: 'dc-drives-voltage-speed-control',
          kind: 'voltage-speed-control',
          title: '改变电枢电压：三种负载下的调速原理',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-voltage-speed-control-summary',
          kind: 'voltage-speed-control-summary',
          title: '电枢电压调速：六项性能指标',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-voltage-speed-example',
          kind: 'embed',
          title: '例 8.3.2：改变电枢电压调速',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-voltage-speed-example.html',
        },
        {
          id: 'dc-drives-field-speed-control',
          kind: 'field-speed-control',
          title: '改变励磁电流：三种负载下的调速原理',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-field-speed-control-summary',
          kind: 'field-speed-control-summary',
          title: '励磁电流调速：六项性能指标',
          chapterId: chapter.id,
        },
        {
          id: 'dc-drives-field-speed-example',
          kind: 'embed',
          title: '例 8.3.3：恒功率负载弱磁调速',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-field-speed-example.html',
        },
        {
          id: 'dc-drives-braking-methods',
          kind: 'embed',
          title: '直流电机制动方法分类与示意',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-braking-methods.html',
        },
        {
          id: 'dc-drives-dynamic-braking-principle',
          kind: 'embed',
          title: '能耗制动：电路与机械特性切换',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-dynamic-braking.html?mode=principle',
        },
        {
          id: 'dc-drives-dynamic-braking-stop',
          kind: 'embed',
          title: '能耗制动：迅速停机',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-dynamic-braking.html?mode=stop',
        },
        {
          id: 'dc-drives-dynamic-braking-lowering',
          kind: 'embed',
          title: '能耗制动：下放重物',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-dynamic-braking.html?mode=lowering',
        },
        {
          id: 'dc-drives-braking-example-question',
          kind: 'embed',
          title: '例 8.4.1：能耗制动电阻计算',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-braking-example-question.html',
        },
        {
          id: 'dc-drives-plugging-braking-stop',
          kind: 'embed',
          title: '反接制动：迅速停机',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-plugging-braking.html?mode=stop',
        },
        {
          id: 'dc-drives-plugging-braking-stop-resistance',
          kind: 'embed',
          title: '反接制动：停机制动效果与电阻选择',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-plugging-braking.html?mode=stop-resistance',
        },
        {
          id: 'dc-drives-plugging-braking-lowering',
          kind: 'embed',
          title: '反接制动：下放重物',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-plugging-braking.html?mode=lowering',
        },
        {
          id: 'dc-drives-plugging-braking-lowering-resistance',
          kind: 'embed',
          title: '反接制动：下放速度与电阻选择',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-plugging-braking.html?mode=lowering-resistance',
        },
        {
          id: 'dc-drives-plugging-braking-example',
          kind: 'embed',
          title: '例 8.4.2：反接制动电阻计算',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-plugging-braking-example.html',
        },
        ...(
          [
            ['downhill', '回馈制动：电车下坡'],
            ['voltage', '回馈制动：降低电枢电压调速'],
            ['field', '回馈制动：增加励磁电流调速'],
            ['lowering', '回馈制动：下放重物的电路切换'],
            ['lowering-process', '回馈制动：下放重物的工作点轨迹'],
            ['lowering-resistance', '回馈制动：下放速度与电阻选择'],
            ['lowering-check', '回馈制动：制动瞬间的电流校验'],
            ['comparison', '反接制动与反向回馈制动比较'],
          ] as const
        ).map(([mode, title]) => ({
          id: `dc-drives-regenerative-braking-${mode}`,
          kind: 'embed' as const,
          title,
          chapterId: chapter.id,
          embedUrl: `/dc-motor-regenerative-braking.html?mode=${mode}`,
        })),
        {
          id: 'dc-drives-four-quadrant-motoring',
          kind: 'embed',
          title: '他励电动机在四象限中的运行状态',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-four-quadrant-motoring.html',
        },
        {
          id: 'dc-drives-shunt-starting',
          kind: 'embed',
          title: '并励直流电动机拖动：接线与起动',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-shunt-drive.html?mode=starting',
        },
        {
          id: 'dc-drives-shunt-control-braking',
          kind: 'embed',
          title: '并励直流电动机拖动：调速与制动',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-shunt-drive.html?mode=control',
        },
      );
    }

    if (chapter.id === 'introduction') {
      chapterSlides.push(
        {
          id: 'introduction-motor-advantages-environment',
          kind: 'motor-advantage',
          title: '电机的优势：环保',
          chapterId: chapter.id,
          advantage: 'environment',
        },
        {
          id: 'introduction-motor-advantages-convenience',
          kind: 'motor-advantage',
          title: '电机的优势：应用便捷',
          chapterId: chapter.id,
          advantage: 'convenience',
        },
        {
          id: 'introduction-motor-advantages-performance',
          kind: 'motor-advantage',
          title: '电机的优势：高性能',
          chapterId: chapter.id,
          advantage: 'performance',
        },
        {
          id: 'introduction-motor-advantages-adaptability',
          kind: 'motor-advantage',
          title: '电机的优势：适应性强',
          chapterId: chapter.id,
          advantage: 'adaptability',
        },
      );
      chapterSlides.push(
        ...motorHistoryPages.map(
          ({ page, title }): Slide => ({
            id: `introduction-motor-history-${page}`,
            kind: 'motor-history',
            title,
            chapterId: chapter.id,
            page,
          }),
        ),
      );
    }

    if (chapter.id === 'magnetic-circuits') {
      chapterSlides.push(
        {
          id: 'magnetic-circuits-maxwell-eli5',
          kind: 'embed',
          title: '麦克斯韦方程组：电和磁的四条规则',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-eli5.html',
        },
        {
          id: 'magnetic-circuits-gauss-electric',
          kind: 'embed',
          title: '电荷怎样产生电场？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=electric',
        },
        {
          id: 'magnetic-circuits-gauss-magnetic',
          kind: 'embed',
          title: '磁场为什么没有起点和终点？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=magnetic',
        },
        {
          id: 'magnetic-circuits-faraday',
          kind: 'embed',
          title: '变化的磁场怎样产生电场？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=faraday',
        },
        {
          id: 'magnetic-circuits-faraday-irregular',
          kind: 'embed',
          title: '线圈不是圆环，仍会产生感生电场吗？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=faraday-irregular',
        },
        {
          id: 'magnetic-circuits-ampere-maxwell',
          kind: 'embed',
          title: '真实电流怎样产生磁场？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=ampere-current',
        },
        {
          id: 'magnetic-circuits-ampere-maxwell-displacement',
          kind: 'embed',
          title: '位移电流怎样产生磁场？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-maxwell-detail.html?law=ampere-displacement',
        },
        {
          id: 'magnetic-circuits-field-basics',
          kind: 'embed',
          title: '为什么有磁场？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-field-basics.html',
        },
        {
          id: 'magnetic-circuits-iron-core',
          kind: 'embed',
          title: '为什么要铁心？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-iron-core.html',
        },
        {
          id: 'magnetic-circuits-saturation',
          kind: 'embed',
          title: '铁心为什么会饱和？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-saturation.html',
        },
        {
          id: 'magnetic-circuits-calculation',
          kind: 'embed',
          title: '怎样算磁路？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-calculation.html',
        },
        {
          id: 'magnetic-circuits-air-gap',
          kind: 'embed',
          title: '为什么气隙最关键？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-air-gap.html',
        },
        {
          id: 'magnetic-circuits-ac-losses',
          kind: 'embed',
          title: '交流为什么产生铁耗？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-ac-losses.html',
        },
        {
          id: 'magnetic-circuits-lamination',
          kind: 'embed',
          title: '为什么采用硅钢片叠片铁芯？',
          chapterId: chapter.id,
          embedUrl: '/magnetic-lamination.html',
        },
      );
    }

    if (chapter.id === 'dc-machines') {
      chapterSlides.push(
        {
          id: 'dc-machines-uses-types',
          kind: 'embed',
          title: '直流电机的用途与种类',
          chapterId: chapter.id,
          embedUrl: '/dc-machine-uses-types.html',
        },
        {
          id: 'dc-motor-fixed-current',
          kind: 'embed',
          title: '直流电动机原理：不换向的线圈',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-fixed-current.html',
        },
        {
          id: 'dc-motor-commutator',
          kind: 'embed',
          title: '直流电动机原理：电刷与换向器',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-commutator.html',
        },
        {
          id: 'dc-motor-reversibility',
          kind: 'embed',
          title: '换向装置与直流电机的可逆原理',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-reversibility.html',
        },
        {
          id: 'dc-generator-slip-rings',
          kind: 'embed',
          title: '直流发电机原理：没有换向器',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-slip-rings.html',
        },
        {
          id: 'dc-generator-commutator',
          kind: 'embed',
          title: '直流发电机原理：电刷与换向器',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-commutator.html',
        },
        ...[
          ['overview', '直流电机真实结构：总体结构'],
          ['stator', '直流电机真实结构：定子'],
          ['rotor', '直流电机真实结构：转子与电枢'],
          ['contact', '直流电机真实结构：电刷与换向器'],
          ['assembly', '直流电机真实结构：装配关系'],
          ['function', '直流电机真实结构：功能链'],
          ['sources', '直流电机真实结构：资料与术语'],
        ].map(
          ([page, title]): Slide => ({
            id: `dc-motor-structure-${page}`,
            kind: 'embed',
            title,
            chapterId: chapter.id,
            embedUrl: `/dc-motor-structure.html?page=${page}`,
          }),
        ),
        {
          id: 'dc-motor-eight-coils',
          kind: 'embed',
          title: '八线圈电枢：多极换向与并联支路',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-eight-coils.html',
        },
        {
          id: 'dc-motor-lap-wave-five',
          kind: 'embed',
          title: '4P·5S·5C：叠绕组与波绕组可重构电枢',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-lap-wave-five.html',
        },
        {
          id: 'dc-motor-frogleg-simplex',
          kind: 'embed',
          title: '4P·8S·8C：Frog-Leg 与 Simplex 可重构电枢',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-frogleg-simplex.html',
        },
        {
          id: 'dc-machine-main-parts',
          kind: 'embed',
          title: '直流电机：定子、转子、励磁与电枢',
          chapterId: chapter.id,
          embedUrl: '/dc-machine-main-parts.html',
        },
        {
          id: 'dc-machine-excitation',
          kind: 'embed',
          title: '直流电动机与发电机的励磁方式',
          chapterId: chapter.id,
          embedUrl: '/dc-machine-excitation.html',
        },
        {
          id: 'dc-generator-self-excitation',
          kind: 'embed',
          title: '直流发电机：自励如何建压？',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-self-excitation.html',
        },
        {
          id: 'dc-machine-rated-data',
          kind: 'embed',
          title: '电机铭牌：额定数据与额定工况',
          chapterId: chapter.id,
          embedUrl: '/dc-machine-rated-data.html',
        },
        {
          id: 'dc-motor-nameplate-example',
          kind: 'embed',
          title: '例题 1：直流电动机额定运行计算',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-nameplate-example.html',
        },
        {
          id: 'dc-generator-nameplate-example',
          kind: 'embed',
          title: '例题 2：直流发电机额定运行计算',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-nameplate-example.html',
        },
        {
          id: 'dc-armature-reaction',
          kind: 'embed',
          title: '直流电机的电枢反应',
          chapterId: chapter.id,
          embedUrl: '/dc-armature-reaction.html',
        },
        {
          id: 'dc-motor-torque-single-conductor',
          kind: 'embed',
          title: '电磁转矩：从每极磁通到单根导体转矩',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-torque-single.html',
        },
        {
          id: 'dc-motor-torque-total',
          kind: 'embed',
          title: '电磁转矩：从单根导体到整台电机',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-torque-total.html',
        },
        {
          id: 'dc-motor-torque-summary',
          kind: 'embed',
          title: '电磁转矩：大小、方向与性质',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-torque-summary.html',
        },
        {
          id: 'dc-generator-emf-single-conductor',
          kind: 'embed',
          title: '电动势：从每极磁通到单根导体电动势',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-emf-single.html',
        },
        {
          id: 'dc-generator-emf-total',
          kind: 'embed',
          title: '电动势：从单根导体到整台电机',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-emf-total.html',
        },
        {
          id: 'dc-machine-constants-relation',
          kind: 'embed',
          title: '转矩系数与电动势系数的关系',
          chapterId: chapter.id,
          embedUrl: '/dc-machine-constants-relation.html',
        },
        {
          id: 'dc-motor-voltage-balance',
          kind: 'embed',
          title: '他励直流电动机的电压平衡方程',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-voltage-balance.html',
        },
        {
          id: 'dc-motor-load-current',
          kind: 'embed',
          title: '稳态电枢电流由谁决定？',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-load-current.html',
        },
        {
          id: 'dc-motor-mechanical-characteristic',
          kind: 'embed',
          title: '直流电动机的机械特性',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-mechanical-characteristic.html',
        },
        {
          id: 'dc-motor-field-loss',
          kind: 'embed',
          title: '励磁突然断电：飞车还是堵转？',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-field-loss.html',
        },
        {
          id: 'dc-motor-torque-direction',
          kind: 'embed',
          title: '电磁转矩方向：磁场与电枢电流共同决定',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-torque-direction.html',
        },
        {
          id: 'dc-motor-shunt-formulas',
          kind: 'embed',
          title: '并励直流电动机的基本公式',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-shunt-formulas.html',
        },
        {
          id: 'dc-motor-shunt-example',
          kind: 'embed',
          title: '例题 3：并励直流电动机运行计算',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-shunt-example.html',
        },
        {
          id: 'dc-motor-series-electrical-torque',
          kind: 'embed',
          title: '串励电动机：电压、电流与转矩特性',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-series-electrical-torque.html',
        },
        {
          id: 'dc-motor-series-speed',
          kind: 'embed',
          title: '串励电动机：转速与软机械特性',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-series-speed.html',
        },
        {
          id: 'dc-motor-series-applications',
          kind: 'embed',
          title: '串励电动机：应用与运行限制',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-series-applications.html',
        },
        {
          id: 'dc-motor-shunt-power',
          kind: 'embed',
          title: '并励直流电动机的功率与损耗',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-shunt-power.html',
        },
        {
          id: 'dc-motor-power-anatomy',
          kind: 'embed',
          title: '功率与损耗：对应电机的真实部件',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-power-anatomy.html',
        },
        {
          id: 'dc-motor-power-flow',
          kind: 'embed',
          title: '功率传递：从功率流图到电机部件',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-power-flow.html',
        },
        {
          id: 'dc-motor-power-torque-formulas',
          kind: 'embed',
          title: '直流电动机：功率与转矩公式汇总',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-power-torque-formulas.html',
        },
        {
          id: 'dc-motor-power-flow-torque',
          kind: 'embed',
          title: '直流电动机：功率流图与机械转矩',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-power-flow-torque.html',
        },
        {
          id: 'dc-motor-power-example',
          kind: 'embed',
          title: '例题 4：并励直流电动机功率与效率计算',
          chapterId: chapter.id,
          embedUrl: '/dc-motor-power-example.html',
        },
        {
          id: 'dc-generator-experiment',
          kind: 'embed',
          title: '他励直流发电机：励磁与负载实验',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-experiment.html',
        },
        {
          id: 'dc-armature-saturation',
          kind: 'embed',
          title: '电枢反应：饱和、磁通与反电势',
          chapterId: chapter.id,
          embedUrl: '/dc-armature-saturation.html',
        },
        {
          id: 'dc-generator-external-characteristic',
          kind: 'embed',
          title: '直流发电机：外特性、电压调整率与调整特性',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-external-characteristic.html',
        },
        {
          id: 'dc-generator-voltage-example',
          kind: 'embed',
          title: '例题 5：他励直流发电机空载与满载电压',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-voltage-example.html',
        },
        {
          id: 'dc-generator-shunt-principle',
          kind: 'embed',
          title: '并励直流发电机：剩磁与自励原理',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-shunt.html?page=principle',
        },
        {
          id: 'dc-generator-shunt-buildup',
          kind: 'embed',
          title: '并励直流发电机：建压过程与工作点',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-shunt.html?page=buildup',
        },
        {
          id: 'dc-generator-shunt-critical',
          kind: 'embed',
          title: '并励直流发电机：临界电阻与转速',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-shunt.html?page=critical',
        },
        {
          id: 'dc-generator-shunt-load',
          kind: 'embed',
          title: '并励直流发电机：负载、外特性与短路',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-shunt.html?page=load',
        },
        {
          id: 'dc-generator-shunt-power',
          kind: 'embed',
          title: '并励直流发电机的功率与损耗',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-shunt-power.html',
        },
        {
          id: 'dc-generator-power-anatomy',
          kind: 'embed',
          title: '发电机功率与损耗：对应真实部件',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-anatomy.html',
        },
        {
          id: 'dc-generator-power-flow',
          kind: 'embed',
          title: '发电机功率传递：从流图到部件',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-flow.html',
        },
        {
          id: 'dc-generator-power-torque-formulas',
          kind: 'embed',
          title: '直流发电机：功率与转矩公式汇总',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-torque-formulas.html',
        },
        {
          id: 'dc-generator-power-flow-torque',
          kind: 'embed',
          title: '直流发电机：功率流图与机械转矩',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-flow-torque.html',
        },
        {
          id: 'dc-generator-power-example',
          kind: 'embed',
          title: '例题 6：并励直流发电机电输出与电磁转矩',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-example.html',
        },
        {
          id: 'dc-generator-power-example-efficiency',
          kind: 'embed',
          title: '例题 6（续）：并励直流发电机机械输入与效率',
          chapterId: chapter.id,
          embedUrl: '/dc-generator-power-example-efficiency.html',
        },
      );
    }

    if (chapter.id === 'transformers') {
      const classificationPages = [
        ['overview', '变压器分类：先分清分类依据'],
        ['core', '按铁芯结构：心式变压器'],
        ['shell', '按铁芯结构：单相壳式变压器'],
        ['cooling', '按绝缘与冷却介质：油浸式与干式'],
        ['applications', '按用途：电力、仪用与专用变压器'],
        ['isolation', '隔离变压器与电源变压器'],
        ['synthesis', '分类归纳：一台变压器的多个标签'],
      ] as const;
      chapterSlides.push(
        ...classificationPages.map(
          ([page, title]): Slide => ({
            id: `transformers-classification-${page}`,
            kind: 'embed',
            title,
            chapterId: chapter.id,
            embedUrl: `/transformer-classification.html?page=${page}`,
          }),
        ),
        {
          id: 'transformers-working-principle',
          kind: 'embed',
          title: '单相变压器：从施加电压到带载稳态',
          chapterId: chapter.id,
          embedUrl: '/transformer-working-principle.html',
        },
        {
          id: 'transformers-voltage-leakage',
          kind: 'embed',
          title: '变压器电压方程：从漏磁通到漏抗',
          chapterId: chapter.id,
          embedUrl: '/transformer-voltage-leakage.html',
        },
        {
          id: 'transformers-voltage-ratio',
          kind: 'embed',
          title: '电压变换比',
          chapterId: chapter.id,
          embedUrl: '/transformer-voltage-ratio.html',
        },
        {
          id: 'transformers-current-ratio',
          kind: 'embed',
          title: '电流变换比：功率平衡与磁动势平衡',
          chapterId: chapter.id,
          embedUrl: '/transformer-current-ratio.html',
        },
        {
          id: 'transformers-impedance-transformation',
          kind: 'embed',
          title: '阻抗变换：负载折算到原边',
          chapterId: chapter.id,
          embedUrl: '/transformer-impedance-transformation.html',
        },
        {
          id: 'transformers-impedance-matching-example',
          kind: 'embed',
          title: '例 2.2.1：扬声器的阻抗匹配',
          chapterId: chapter.id,
          embedUrl: '/transformer-impedance-matching-example.html',
        },
        {
          id: 'transformers-three-phase',
          kind: 'embed',
          title: '三相变压器：组式与心式',
          chapterId: chapter.id,
          embedUrl: '/transformer-three-phase.html',
        },
        {
          id: 'transformers-three-phase-connections',
          kind: 'embed',
          title: '三相变压器：绕组的联结方式',
          chapterId: chapter.id,
          embedUrl: '/transformer-three-phase-connections.html',
        },
        {
          id: 'transformers-three-phase-example-question',
          kind: 'embed',
          title: '例 2.2.2：三相变压器的线量、相量与功率',
          chapterId: chapter.id,
          embedUrl: '/transformer-three-phase-example-question.html',
        },
        {
          id: 'transformers-core-lamination',
          kind: 'embed',
          title: '变压器铁芯：奇偶层交错叠片',
          chapterId: chapter.id,
          embedUrl: '/transformer-core-lamination.html',
        },
        {
          id: 'transformers-rated-voltage-current',
          kind: 'embed',
          title: '变压器的额定值：电压、电流与容量',
          chapterId: chapter.id,
          embedUrl: '/transformer-rated-voltage-current.html',
        },
        {
          id: 'transformers-rated-capacity-frequency',
          kind: 'embed',
          title: '变压器的额定频率：50 Hz 与 60 Hz',
          chapterId: chapter.id,
          embedUrl: '/transformer-rated-capacity-frequency.html',
        },
        {
          id: 'transformers-rated-current-example-high-voltage',
          kind: 'embed',
          title: '例 2.4.1：高压绕组的额定线电流与相电流',
          chapterId: chapter.id,
          embedUrl: '/transformer-rated-current-example-high-voltage.html',
        },
        {
          id: 'transformers-rated-current-example-low-voltage',
          kind: 'embed',
          title: '例 2.4.1（续）：低压绕组的额定线电流与相电流',
          chapterId: chapter.id,
          embedUrl: '/transformer-rated-current-example-low-voltage.html',
        },
        {
          id: 'transformers-equivalent-circuit-referral',
          kind: 'embed',
          title: '变压器等效电路：二次侧折算',
          chapterId: chapter.id,
          embedUrl: '/transformer-equivalent-circuit-referral.html',
        },
        {
          id: 'transformers-t-equivalent-circuit',
          kind: 'embed',
          title: '变压器：从二次侧折算到 T 形等效电路',
          chapterId: chapter.id,
          embedUrl: '/transformer-t-equivalent-circuit.html',
        },
        {
          id: 'transformers-simplified-equivalent-circuit',
          kind: 'embed',
          title: '变压器：简化等效电路',
          chapterId: chapter.id,
          embedUrl: '/transformer-simplified-equivalent-circuit.html',
        },
        {
          id: 'transformers-equivalent-circuit-example',
          kind: 'embed',
          title: '例 2.5.1：用两种等效电路求负载电流与电压',
          chapterId: chapter.id,
          embedUrl: '/transformer-equivalent-circuit-example.html',
        },
        {
          id: 'transformers-basic-equations',
          kind: 'embed',
          title: '变压器的基本方程式',
          chapterId: chapter.id,
          embedUrl: '/transformer-basic-equations.html',
        },
        {
          id: 'transformers-inductive-load-phasors',
          kind: 'embed',
          title: '变压器：负载相量图',
          chapterId: chapter.id,
          embedUrl: '/transformer-inductive-load-phasors.html',
        },
        {
          id: 'transformers-no-load-test',
          kind: 'embed',
          title: '变压器的空载试验',
          chapterId: chapter.id,
          embedUrl: '/transformer-no-load-test.html',
        },
        {
          id: 'transformers-short-circuit-test',
          kind: 'embed',
          title: '变压器的短路试验',
          chapterId: chapter.id,
          embedUrl: '/transformer-short-circuit-test.html',
        },
        {
          id: 'transformers-three-phase-tests',
          kind: 'embed',
          title: '三相变压器的试验接线',
          chapterId: chapter.id,
          embedUrl: '/transformer-three-phase-tests.html',
        },
        {
          id: 'transformers-three-phase-test-example',
          kind: 'embed',
          title: '例 2.6.1：三相变压器的空载与短路试验计算',
          chapterId: chapter.id,
          embedUrl: '/transformer-three-phase-test-example.html',
        },
        {
          id: 'transformers-external-characteristic',
          kind: 'embed',
          title: '变压器：运行外特性',
          chapterId: chapter.id,
          embedUrl: '/transformer-external-characteristic.html',
        },
        {
          id: 'transformers-voltage-regulation-phasors',
          kind: 'embed',
          title: '变压器：电压调整率',
          chapterId: chapter.id,
          embedUrl: '/transformer-voltage-regulation.html',
        },
        {
          id: 'transformers-voltage-regulation',
          kind: 'embed',
          title: '变压器：电压调整率',
          chapterId: chapter.id,
          embedUrl: '/transformer-voltage-regulation.html',
        },
        {
          id: 'transformers-power-losses',
          kind: 'embed',
          title: '变压器：功率与损耗',
          chapterId: chapter.id,
          embedUrl: '/transformer-power-losses.html',
        },
        {
          id: 'transformers-efficiency',
          kind: 'embed',
          title: '变压器：效率公式的推导',
          chapterId: chapter.id,
          embedUrl: '/transformer-efficiency.html',
        },
        {
          id: 'transformers-efficiency-characteristic',
          kind: 'embed',
          title: '变压器：效率特性',
          chapterId: chapter.id,
          embedUrl: '/transformer-efficiency-characteristic.html',
        },
        {
          id: 'transformers-regulation-efficiency-example',
          kind: 'embed',
          title: '例 2.7.1：变压器的电压调整率与满载效率',
          chapterId: chapter.id,
          embedUrl: '/transformer-regulation-efficiency-example.html',
        },
        {
          id: 'transformers-vector-group',
          kind: 'embed',
          title: '三相变压器：联结组别',
          chapterId: chapter.id,
          embedUrl: '/transformer-vector-group.html',
        },
        {
          id: 'transformers-vector-group-clock',
          kind: 'embed',
          title: '三相变压器：联结组别的时钟表示法',
          chapterId: chapter.id,
          embedUrl: '/transformer-vector-group.html?view=clock',
        },
        {
          id: 'transformers-yy0-exercise',
          kind: 'embed',
          title: '例题：Yy0 联结组别的正向与逆向分析',
          chapterId: chapter.id,
          embedUrl: '/transformer-yy0-exercise.html',
        },
        {
          id: 'transformers-yy6-exercise',
          kind: 'embed',
          title: '例题：Yy6 联结组别的正向与逆向分析',
          chapterId: chapter.id,
          embedUrl: '/transformer-yy0-exercise.html?group=Yy6',
        },
        {
          id: 'transformers-yy4-exercise',
          kind: 'embed',
          title: '例题：Yy4 联结组别的正向与逆向分析',
          chapterId: chapter.id,
          embedUrl: '/transformer-yy0-exercise.html?group=Yy4',
        },
        {
          id: 'transformers-yd11-exercise',
          kind: 'embed',
          title: '例题：Yd11 联结组别的正向与逆向分析',
          chapterId: chapter.id,
          embedUrl: '/transformer-yy0-exercise.html?group=Yd11',
        },
        {
          id: 'transformers-yd1-exercise',
          kind: 'embed',
          title: '例题：Yd1 联结组别的正向与逆向分析',
          chapterId: chapter.id,
          embedUrl: '/transformer-yy0-exercise.html?group=Yd1',
        },
      );
    }

    if (chapter.id === 'induction-machines') {
      chapterSlides.push({
        id: 'induction-machines-war-of-currents',
        kind: 'video',
        title: '交直流之争：爱迪生与特斯拉',
        chapterId: chapter.id,
        eyebrow: { label: 'HISTORY', topic: '电机发展史' },
        lead: '19 世纪末，爱迪生推广直流供电，特斯拉与威斯汀豪斯推动多相交流。变压器升压利于远距离输电，旋转磁场驱动异步电机。',
        videoTitle:
          '爱迪生vs特斯拉：童年偶像作为反派的故事，两个天才的世纪对决',
        videoUrl:
          'https://player.bilibili.com/player.html?isOutside=true&bvid=BV1b84y1W7fb&p=1&high_quality=1&danmaku=0&autoplay=0',
        externalUrl: 'https://www.bilibili.com/video/BV1b84y1W7fb/',
      });
      chapterSlides.push({
        id: 'induction-machines-rotating-field',
        kind: 'embed',
        title: '圆形旋转磁场',
        chapterId: chapter.id,
        embedUrl: '/induction-rotating-field.html',
      });
      chapterSlides.push({
        id: 'induction-machines-winding-fields',
        kind: 'embed',
        title: '从两相到多相：旋转磁场与直线行波',
        chapterId: chapter.id,
        embedUrl: '/induction-winding-fields.html',
      });
      chapterSlides.push({
        id: 'induction-machines-synchronous-speed',
        kind: 'embed',
        title: '旋转磁场的同步转速',
        chapterId: chapter.id,
        embedUrl: '/induction-synchronous-speed.html',
      });
      chapterSlides.push({
        id: 'induction-machines-multipole-field',
        kind: 'embed',
        title: '多极旋转磁场',
        chapterId: chapter.id,
        embedUrl: '/induction-multipole-field.html',
      });
      chapterSlides.push({
        id: 'induction-machines-phase-sequence',
        kind: 'embed',
        title: '相序与旋转磁场的转向',
        chapterId: chapter.id,
        embedUrl: '/induction-phase-sequence.html',
      });
      chapterSlides.push({
        id: 'induction-machines-working-principle',
        kind: 'embed',
        title: '感应电机怎样旋转起来？',
        chapterId: chapter.id,
        embedUrl: '/induction-working-principle.html',
      });
      chapterSlides.push({
        id: 'induction-machines-current-components',
        kind: 'embed',
        title: '转子电流的有功与无功分量',
        chapterId: chapter.id,
        embedUrl: '/induction-current-components.html',
      });
      chapterSlides.push({
        id: 'induction-machines-slip-states',
        kind: 'embed',
        title: '转差率与五种运行状态',
        chapterId: chapter.id,
        embedUrl: '/induction-slip-states.html',
      });
      chapterSlides.push(
        {
          id: 'induction-machines-speed-example',
          kind: 'embed',
          title: '例 6-1：异步电动机的转速与转差率',
          chapterId: chapter.id,
          embedUrl: '/induction-speed-example.html',
        },
        {
          id: 'induction-machines-rated-current-example',
          kind: 'embed',
          title: '练习 6-1：异步电动机的额定数据计算',
          chapterId: chapter.id,
          embedUrl: '/induction-rated-current-example.html',
        },
        {
          id: 'induction-machines-anatomy',
          kind: 'embed',
          title: '异步电动机的组成',
          chapterId: chapter.id,
          embedUrl: '/induction-motor-anatomy.html',
        },
        {
          id: 'induction-machines-stator-winding',
          kind: 'embed',
          title: '异步电机的定子铁芯与绕组',
          chapterId: chapter.id,
          embedUrl: '/induction-stator-winding.html',
        },
        {
          id: 'induction-machines-rotor',
          kind: 'embed',
          title: '异步电机的转子铁芯与绕组',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor.html',
        },
        {
          id: 'induction-machines-nameplate',
          kind: 'embed',
          title: '异步电动机铭牌：各额定值的定义',
          chapterId: chapter.id,
          embedUrl: '/induction-nameplate.html',
        },
        {
          id: 'induction-machines-nameplate-example',
          kind: 'embed',
          title: '例 3.4.1：异步电动机的额定运行计算',
          chapterId: chapter.id,
          embedUrl: '/induction-nameplate-example.html',
        },
        {
          id: 'induction-machines-flux',
          kind: 'embed',
          title: '异步电机的主磁通与漏磁通',
          chapterId: chapter.id,
          embedUrl: '/induction-flux.html',
        },
        {
          id: 'induction-machines-transformer-analogy',
          kind: 'embed',
          title: '异步电机与变压器的类比',
          chapterId: chapter.id,
          embedUrl: '/induction-transformer-analogy.html',
        },
        {
          id: 'induction-machines-no-load',
          kind: 'embed',
          title: '空载电流与空载磁动势：与变压器的电磁关系',
          chapterId: chapter.id,
          embedUrl: '/induction-no-load.html',
        },
        {
          id: 'induction-machines-stator-equation',
          kind: 'embed',
          title: '定子与转子的电动势平衡方程',
          chapterId: chapter.id,
          embedUrl: '/induction-stator-equation.html',
        },
        {
          id: 'induction-machines-rotor-relations',
          kind: 'embed',
          title: '转子旋转的电磁关系：转速、转差率与转子频率',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-relations.html',
        },
        {
          id: 'induction-machines-rotor-emf-example',
          kind: 'embed',
          title: '例 3.5.1：转子电动势与频率计算',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-emf-example.html',
        },
        {
          id: 'induction-machines-mmf-balance',
          kind: 'embed',
          title: '三相异步电机的磁动势平衡方程',
          chapterId: chapter.id,
          embedUrl: '/induction-mmf-balance.html',
        },
        {
          id: 'induction-machines-equivalent-referral',
          kind: 'embed',
          title: '异步电机等效电路：绕组折算',
          chapterId: chapter.id,
          embedUrl: '/induction-equivalent-referral.html',
        },
        {
          id: 'induction-machines-frequency-referral',
          kind: 'embed',
          title: '异步电机等效电路：频率折算',
          chapterId: chapter.id,
          embedUrl: '/induction-frequency-referral.html',
        },
        {
          id: 'induction-machines-equivalent-circuits',
          kind: 'embed',
          title: '异步电机的 T 型与简化等效电路',
          chapterId: chapter.id,
          embedUrl: '/induction-equivalent-circuits.html',
        },
        {
          id: 'induction-machines-circuit-operating-states',
          kind: 'embed',
          title: 'T 型等效电路与实际工况',
          chapterId: chapter.id,
          embedUrl: '/induction-circuit-operating-states.html',
        },
        {
          id: 'induction-machines-equivalent-circuit-example',
          kind: 'embed',
          title: '例 3.7.1：异步电动机额定相电流计算',
          chapterId: chapter.id,
          embedUrl: '/induction-equivalent-circuit-example.html',
        },
        {
          id: 'induction-machines-basic-equations',
          kind: 'embed',
          title: '三相异步电机的基本方程式',
          chapterId: chapter.id,
          embedUrl: '/induction-basic-equations.html',
        },
        {
          id: 'induction-machines-phasors',
          kind: 'embed',
          title: '三相异步电动机的相量图',
          chapterId: chapter.id,
          embedUrl: '/induction-phasors.html',
        },
        {
          id: 'induction-machines-t-equivalent-current-example',
          kind: 'embed',
          title: '例 3.7.1：T 形等效电路的电流计算',
          chapterId: chapter.id,
          embedUrl: '/induction-t-equivalent-current-example.html',
        },
        {
          id: 'induction-machines-simplified-overload-example',
          kind: 'embed',
          title: '例 3.7.2：简化等效电路与过载判断',
          chapterId: chapter.id,
          embedUrl: '/induction-simplified-overload-example.html',
        },
        {
          id: 'induction-machines-open-locked-rotor-example',
          kind: 'embed',
          title: '例 3.7.3：转子开路与堵转电流计算',
          chapterId: chapter.id,
          embedUrl: '/induction-open-locked-rotor-example.html',
        },
        {
          id: 'induction-machines-power-losses',
          kind: 'embed',
          title: '异步电机：功率、损耗与等效电路',
          chapterId: chapter.id,
          embedUrl: '/induction-power-losses.html',
        },
        {
          id: 'induction-machines-power-flow',
          kind: 'embed',
          title: '异步电动机：功率流与功率平衡',
          chapterId: chapter.id,
          embedUrl: '/induction-power-flow.html',
        },
        {
          id: 'induction-machines-power-torque-formulas',
          kind: 'embed',
          title: '异步电动机：功率与转矩公式汇总',
          chapterId: chapter.id,
          embedUrl: '/induction-power-torque-formulas.html',
        },
        {
          id: 'induction-machines-power-flow-torque',
          kind: 'embed',
          title: '异步电动机：功率流图与各部转矩',
          chapterId: chapter.id,
          embedUrl: '/induction-power-flow-torque.html',
        },
        {
          id: 'induction-machines-load-step-stability',
          kind: 'embed',
          title: '负载突然减小：异步电动机的自稳定过程',
          chapterId: chapter.id,
          embedUrl: '/induction-load-step-stability.html',
        },
        {
          id: 'induction-machines-power-calculation-example',
          kind: 'embed',
          title: '例 3.8.1：异步电动机的功率计算',
          chapterId: chapter.id,
          embedUrl: '/induction-power-calculation-example.html',
        },
        {
          id: 'induction-machines-torque-calculation-example',
          kind: 'embed',
          title: '例 3.8.2：异步电动机的转矩计算',
          chapterId: chapter.id,
          embedUrl: '/induction-torque-calculation-example.html',
        },
        {
          id: 'induction-machines-power-from-torque-example',
          kind: 'embed',
          title: '例 3.8.3：由转矩求异步电动机的功率',
          chapterId: chapter.id,
          embedUrl: '/induction-power-from-torque-example.html',
        },
        {
          id: 'induction-machines-torque-from-power-example',
          kind: 'embed',
          title: '例 3.8.4：由功率求异步电动机的转矩',
          chapterId: chapter.id,
          embedUrl: '/induction-torque-from-power-example.html',
        },
        {
          id: 'induction-machines-simplified-circuit-power-example',
          kind: 'embed',
          title: '例 3.8.5：用简化等效电路求电磁功率和电磁转矩',
          chapterId: chapter.id,
          embedUrl: '/induction-simplified-circuit-power-example.html',
        },
      );
    }

    if (chapter.id === 'induction-drives') {
      chapterSlides.push(
        {
          id: 'induction-drives-electromagnetic-torque-flux',
          kind: 'embed',
          title: '异步电动机电磁转矩：主磁通与转子电流',
          chapterId: chapter.id,
          embedUrl: '/induction-electromagnetic-torque-flux.html',
        },
        {
          id: 'induction-drives-electromagnetic-torque',
          kind: 'embed',
          title: '异步电动机：电磁转矩公式推导',
          chapterId: chapter.id,
          embedUrl: '/induction-electromagnetic-torque.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-parameters',
          kind: 'embed',
          title: '异步电动机机械特性的三个参数',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-parameters.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-derivation',
          kind: 'embed',
          title: '异步电动机机械特性实用公式的推导',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-derivation.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-intersections',
          kind: 'embed',
          title: '异步电动机机械特性：两个自由度',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-intersections.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-example',
          kind: 'embed',
          title: '例 4.1.1：由机械特性求负载转矩与转速',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-example.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-natural',
          kind: 'embed',
          title: '异步电动机的固有特性',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-natural.html',
        },
        {
          id: 'induction-drives-load-torque-example',
          kind: 'embed',
          title: '例 4.1.2：异步电动机的带载能力判断',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-load-example.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-voltage',
          kind: 'embed',
          title: '异步电动机的人为机械特性（一）：改变定子电压',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-voltage.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-rotor-resistance',
          kind: 'embed',
          title: '异步电动机的人为机械特性（二）：改变转子电阻',
          chapterId: chapter.id,
          embedUrl:
            '/induction-mechanical-characteristic-rotor-resistance.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-frequency',
          kind: 'embed',
          title: '异步电动机的人为机械特性（三）：改变定子频率',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-frequency.html',
        },
        {
          id: 'induction-drives-mechanical-characteristic-pole-changing',
          kind: 'embed',
          title: '异步电动机的人为机械特性（四）：改变磁场极对数',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-pole-changing.html',
        },
        {
          id: 'induction-drives-review-torque-slip',
          kind: 'embed',
          title: '例 4.1.1：由转差率求转矩与反求转差率',
          chapterId: chapter.id,
          embedUrl:
            '/induction-mechanical-characteristic-review-torque-slip.html',
        },
        {
          id: 'induction-drives-review-speed',
          kind: 'embed',
          title: '例 4.1.2：四种工况下的稳态转速',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-review-speed.html',
        },
        {
          id: 'induction-drives-review-catalog',
          kind: 'embed',
          title: '例 4.1.3：由电动机产品目录求额定量与起动量',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-review-catalog.html',
        },
        {
          id: 'induction-drives-review-voltage-torque',
          kind: 'embed',
          title: '例 4.1.4：降压前后的最大转矩与起动转矩',
          chapterId: chapter.id,
          embedUrl:
            '/induction-mechanical-characteristic-review-voltage-torque.html',
        },
        {
          id: 'induction-drives-review-load-starting',
          kind: 'embed',
          title: '例 4.1.5：带载运行与直接起动的校核',
          chapterId: chapter.id,
          embedUrl:
            '/induction-mechanical-characteristic-review-load-starting.html',
        },
        {
          id: 'induction-drives-review-maximum-torque',
          kind: 'embed',
          title: '例 4.1.6：电压与频率对最大转矩的影响',
          chapterId: chapter.id,
          embedUrl:
            '/induction-mechanical-characteristic-review-maximum-torque.html',
        },
        {
          id: 'induction-drives-load-characteristics',
          kind: 'load-characteristic-summary',
          title: '负载的机械特性：四类典型生产负载',
          chapterId: chapter.id,
        },
        {
          id: 'induction-drives-operating-point-stability',
          kind: 'induction-stability',
          title: '异步电动机的稳定与不稳定工作点',
          chapterId: chapter.id,
        },
        {
          id: 'induction-drives-starting',
          kind: 'embed',
          title: '三相异步电动机的启动',
          chapterId: chapter.id,
          embedUrl: '/induction-motor-starting.html',
        },
        {
          id: 'induction-machines-reduced-voltage-starting',
          kind: 'embed',
          title: '定子串阻抗减压启动',
          chapterId: chapter.id,
          embedUrl: '/induction-reduced-voltage-starting.html',
        },
        {
          id: 'induction-drives-star-delta-starting',
          kind: 'embed',
          title: '星—三角（Y—Δ）减压启动',
          chapterId: chapter.id,
          embedUrl: '/induction-star-delta-starting.html',
        },
        {
          id: 'induction-drives-autotransformer-starting',
          kind: 'embed',
          title: '异步电机自耦变压器降压启动',
          chapterId: chapter.id,
          embedUrl: '/induction-autotransformer-starting.html',
        },
        {
          id: 'induction-drives-starting-method-example',
          kind: 'embed',
          title: '例 4.3.1：异步电动机启动方式的选择',
          chapterId: chapter.id,
          embedUrl: '/induction-starting-method-example.html',
        },
        {
          id: 'induction-drives-rotor-resistance-starting',
          kind: 'embed',
          title: '绕线式异步电动机：转子串电阻无级启动',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-resistance-starting.html',
        },
        {
          id: 'induction-drives-rotor-stepped-starting',
          kind: 'embed',
          title: '绕线式异步电机转子串电阻有级启动',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-stepped-starting.html',
        },
        {
          id: 'induction-drives-rotor-resistance-starting-calculation',
          kind: 'embed',
          title: '绕线式异步电机：转子有级串电阻启动计算',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-resistance-starting-calculation.html',
        },
        {
          id: 'induction-drives-starting-resistance-example',
          kind: 'embed',
          title: '例 4.3.2：绕线型异步电动机的起动电阻计算',
          chapterId: chapter.id,
          embedUrl: '/induction-starting-resistance-example.html',
        },
        {
          id: 'induction-drives-rotor-starting-frequency-sensitive',
          kind: 'embed',
          title: '绕线式异步电机串频敏变阻器启动',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-starting-frequency-sensitive.html',
        },
        {
          id: 'induction-drives-rotor-starting-cage-design',
          kind: 'embed',
          title: '鼠笼异步电机的深槽与双鼠笼启动设计',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-starting-cage-design.html',
        },
        {
          id: 'induction-drives-speed-control',
          kind: 'induction-speed-control-summary',
          title: '三相异步电动机的调速',
          chapterId: chapter.id,
        },
        {
          id: 'induction-drives-variable-frequency',
          kind: 'embed',
          title: '笼型异步电动机的变频调速',
          chapterId: chapter.id,
          embedUrl: '/induction-variable-frequency.html',
        },
        {
          id: 'induction-drives-variable-frequency-example',
          kind: 'embed',
          title: '例 4.4.1：笼型异步电动机变频调速时的转速计算',
          chapterId: chapter.id,
          embedUrl: '/induction-variable-frequency-example.html',
        },
        {
          id: 'induction-drives-pole-speed-control',
          kind: 'embed',
          title: '笼型异步电动机的变极调速',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-pole-speed.html',
        },
        {
          id: 'induction-drives-pole-speed-example',
          kind: 'embed',
          title: '例 4.4.2：三相多速电动机变极调速时的转速计算',
          chapterId: chapter.id,
          embedUrl: '/induction-pole-speed-example.html',
        },
        {
          id: 'induction-drives-voltage-speed-control',
          kind: 'embed',
          title: '笼型异步电动机的变压调速',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-voltage-speed.html',
        },
        {
          id: 'induction-drives-voltage-speed-example',
          kind: 'embed',
          title: '例 4.4.3：笼型异步电动机变压调速时的转速计算',
          chapterId: chapter.id,
          embedUrl: '/induction-voltage-speed-example.html',
        },
        {
          id: 'induction-drives-rotor-speed-control',
          kind: 'embed',
          title: '绕线型异步电动机转子串电阻调速',
          chapterId: chapter.id,
          embedUrl: '/induction-mechanical-characteristic-rotor-speed.html',
        },
        {
          id: 'induction-drives-rotor-speed-example',
          kind: 'embed',
          title: '例 4.4.4：绕线型异步电动机转子串电阻调速时的转速计算',
          chapterId: chapter.id,
          embedUrl: '/induction-rotor-speed-example.html',
        },
        {
          id: 'induction-drives-cascade-speed-control',
          kind: 'embed',
          title: '绕线型异步电动机的串级调速',
          chapterId: chapter.id,
          embedUrl: '/induction-cascade-speed.html',
        },
        {
          id: 'induction-drives-dynamic-braking',
          kind: 'embed',
          title: '三相异步电动机的能耗制动',
          chapterId: chapter.id,
          embedUrl: '/induction-dynamic-braking.html',
        },
        {
          id: 'induction-drives-braking-characteristic',
          kind: 'embed',
          title: '能耗制动时的机械特性',
          chapterId: chapter.id,
          embedUrl: '/induction-braking-characteristic.html',
        },
        {
          id: 'induction-drives-braking-stop',
          kind: 'embed',
          title: '能耗制动过程：迅速停车',
          chapterId: chapter.id,
          embedUrl: '/induction-braking-stop.html',
        },
        {
          id: 'induction-drives-braking-lowering',
          kind: 'embed',
          title: '能耗制动过程：下放重物',
          chapterId: chapter.id,
          embedUrl: '/induction-braking-lowering.html',
        },
        {
          id: 'induction-drives-plugging-braking',
          kind: 'embed',
          title: '三相异步电动机的反接制动',
          chapterId: chapter.id,
          embedUrl: '/induction-plugging-braking.html',
        },
        {
          id: 'induction-drives-plugging-characteristic',
          kind: 'embed',
          title: '反接制动时的机械特性',
          chapterId: chapter.id,
          embedUrl: '/induction-plugging-characteristic.html',
        },
        {
          id: 'induction-drives-plugging-stop',
          kind: 'embed',
          title: '反接制动：迅速停机',
          chapterId: chapter.id,
          embedUrl: '/induction-plugging-stop.html',
        },
        {
          id: 'induction-drives-plugging-lowering',
          kind: 'embed',
          title: '反接制动：下放重物',
          chapterId: chapter.id,
          embedUrl: '/induction-plugging-lowering.html',
        },
        {
          id: 'induction-drives-regenerative-example',
          kind: 'embed',
          title: '例 4.5.1：回馈制动下放重物时的制动转矩与转速',
          chapterId: chapter.id,
          embedUrl: '/induction-regenerative-example.html',
        },
      );
    }

    return chapterSlides;
  }),
  {
    id: appendixChapter.id,
    kind: 'content',
    title: '附页：变压器交互阅读',
    chapterId: appendixChapter.id,
    lead: appendixChapter.question,
    points: appendixChapter.topics,
    links: [
      {
        title: '阅读附页一 · 高频电源变压器 ↗',
        url: '/transformer-eli5.html',
        kind: 'reference',
      },
      {
        title: '阅读附页二 · 隔离变压器 ↗',
        url: '/isolation-transformer-eli5.html',
        kind: 'reference',
      },
    ],
    note: '点击后在新标签页打开完整网页，可滚动阅读并操作交互图解。',
  },
];
