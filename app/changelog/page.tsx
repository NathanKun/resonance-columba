const UPDATES: { date: string; title?: string; items: string[] }[] = [
  {
    date: "2026-12-23",
    title: "修复",
    items: [
      "议价/抬价成功率按游戏规则修正：成功后的递减改为查表 67% → 57% → 47%（之后保持 47%），不再线性递减；成功率上限 100%；失败加成在成功后清零，与游戏一致。",
    ],
  },
  {
    date: "2026-12-22",
    title: "性能优化",
    items: ["大幅减少打开页面时的网络请求：合并乘员头像、优化静态资源与行情数据的缓存。行情数据的更新频率不变。"],
  },
  {
    date: "2026-12-21",
    title: "功能更新",
    items: ["制造页的最优卖出城市遵循个性化设置中的「排除城市」，被排除的城市不再参与最优城市选择。"],
  },
  {
    date: "2026-12-20",
    title: "功能更新与修复",
    items: [
      "一图流新增城市筛选：选择至少 2 个城市时表格仅显示所选城市；排序列表仅显示包含所选城市的路线。",
      "乘员共振筛选新增「税率」选项。",
      "包含武林源的路线在一图流详情与环路推荐中新增交子/铁盟币利润及综合效率；计算说明中补充净收支统计、1 交子 = 20 铁盟币折算取整（不影响原净收支计算）与综合效率口径。",
      "配置码导入会忽略当前数据包已移除的角色，兼容旧配置码。",
    ],
  },
  {
    date: "2026-12-18",
    title: "功能更新与修复",
    items: [
      "武林源类别进货量加成顺序调整为：食品、工艺品、布料、嗜好品。",
      "修正首次议价成功率加成仅第一次尝试生效，首次失败后重试不再获得加成。",
      "乘员共振新增筛选：已填写 / 未填写 / 进货加成 / 议价加成。",
      "个性化配置新增配置码导入 / 导出：配置压缩后可通过剪贴板复制或导入；导出剔除云同步 ID，导入保留接收端绑定并校验无效配置。",
    ],
  },
  {
    date: "2026-12-17",
    title: "功能更新与修复",
    items: [
      "个性化设置新增「武林源加成」：类别进货量加成、产线（明前龙井/龙井茶基础进货量）与减税任务。",
      "个性化设置中的声望等级支持设置为 0；武林源在计算中始终按 0 级声望处理。",
      "修正税率计算：买入税与卖出税分别使用对应城市的共鸣减税，避免重复叠加；武林源使用独立的 15% 基础税率。",
      "硬核模拟新增「单位利润」列（单票利润 / 单票舱位）。",
      "路线页新增「重新计算」按钮。",
      "配置或行情变化后保留上一次结果并提示已过期，重新计算后仅更新当前标签页结果。",
      "路线页各标签页始终保留状态，但后台标签页不再执行计算。",
      "一图流仅计算所需的进货次数；未开启「来回」时跳过往返计算，并加入防抖。",
      "新增「更新说明」页面。",
      "重新计算前会等待个性化设置读取完成，避免使用默认配置。",
    ],
  },
  {
    date: "2026-11-20",
    title: "功能更新",
    items: ["个性化设置新增「排除城市」选项，被排除的城市不参与线路计算。"],
  },
  {
    date: "2026-11-15",
    title: "功能更新与修复",
    items: [
      "新增全交易所与单商品的进货量加成设置，并计入进货量计算。",
      "修正共鸣技能中的议价与驾驶疲劳效果。",
      "补充缺失的角色头像，无头像时回退显示名称首字。",
      "修正议价失败疲劳的技能描述文案。",
      "Firebase 未配置时回退至上游价格数据；价格接口增加错误处理与状态码。",
      "Firebase 初始化改为惰性加载，API 未配置时返回明确错误。",
    ],
  },
  {
    date: "2025-12-19",
    title: "维护更新",
    items: [
      "升级 Next.js 16 等依赖，修复 React Server Components 安全漏洞。",
      "限制客户端打包为单 chunk 并禁用链接预取，减少边缘请求。",
    ],
  },
  {
    date: "2025-10-24",
    items: ["修复配方「涤纶 - 树脂复合木板」层压指南的栈溢出问题。"],
  },
  {
    date: "2025-08-20",
    items: ["升级依赖；修复乘员共振技能选择区域固定高度问题。"],
  },
  {
    date: "2025-04-23",
    items: ["更新雪金城初始玩家配置；加宽一图流表格并移除横向滚动条。"],
  },
  {
    date: "2025-04-12",
    items: ["开放塔图站。"],
  },
  {
    date: "2025-01-04",
    items: [
      "将城市、城市声望与疲劳数据迁移至 resonance-data-columba 数据包。",
      "补充岚心城与栖羽站的疲劳数据。",
    ],
  },
  {
    date: "2024-12-24",
    title: "功能更新与修复",
    items: [
      "开放远星大桥。",
      "价格接口改用 productsV2 数据；价格表禁用直接编辑。",
      "优化价格缓存与刷新间隔（API 缓存 90 秒，前端轮询延迟 90 秒）。",
      "修复未开放城市缺少声望导致的计算问题；修复无买价商品导致环路计算出错。",
    ],
  },
  {
    date: "2024-11-24",
    items: ["个性化设置支持开启/关闭常驻活动（如红茶战争）。"],
  },
  {
    date: "2024-11-14",
    items: ["支持角色共鸣的税率减免技能。"],
  },
  {
    date: "2024-11-07",
    items: ["价格表支持隐藏商品并持久化配置；角色头像支持自动下载。"],
  },
  {
    date: "2024-10-23",
    items: ["新增汇流塔数据；修复疲劳计算相关问题。"],
  },
];

export default function ChangelogPage() {
  return (
    <div className="bg-white dark:bg-gray-800 p-12 shadow-xl ring-1 ring-gray-900/5 rounded-lg backdrop-blur-lg max-w-2xl mx-auto my-4 w-full">
      <div className="flex justify-between items-center mb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">更新说明</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Changelog</p>
        </div>
      </div>
      <div className="flex flex-col space-y-8">
        {UPDATES.map((update) => (
          <section key={update.date}>
            <div className="flex items-baseline gap-2">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{update.date}</h3>
              {update.title && <span className="text-sm text-gray-500 dark:text-gray-400">{update.title}</span>}
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-gray-600 dark:text-gray-300">
              {update.items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
