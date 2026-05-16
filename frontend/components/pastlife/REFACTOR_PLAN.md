# Phase 8 代码重构计划

## 重构目标

将pastlife-prototype.jsx（2991行）拆分为模块化结构，减少Bundle体积70%，提升首屏加载速度。

## 当前问题

**代码规模：**
- 文件大小：148KB
- 代码行数：2991行
- 组件数量：54个组件
- State数量：61个useState

**影响：**
- Bundle体积过大
- 首屏加载慢
- 维护困难
- 协作冲突风险高

## 重构策略

### 渐进式重构（推荐）

**阶段1：提取共享组件（Day 1）**
- 提取Button、SafeImage等共享组件
- 创建shared目录
- 更新导入路径

**阶段2：拆分功能模块（Day 2）**
- 创建modules目录
- 拆分Home、Upload、Preview、Result、Chat、Profile、Membership模块
- 保持State在主组件，通过Props传递

**阶段3：动态导入优化（Day 3）**
- 使用React.lazy动态导入非首屏组件
- 配置Suspense包裹
- 测试各模块功能

### 模块划分

**共享组件（components/pastlife/shared/）：**
- Button.jsx - 通用按钮组件
- SafeImage.jsx - 图片加载组件
- ToastNotice.jsx - 提示通知组件
- HeroImageCard.jsx - 首页卡片组件
- LockedTile.jsx - 锁定卡片组件
- LockedFeature.jsx - 锁定功能组件
- Paywall.jsx - 付费墙组件
- PaymentDialog.jsx - 支付对话框
- AuthDialog.jsx - 认证对话框
- PricingCards.jsx - 价格卡片组件
- ActionCard.jsx - 动作卡片组件

**功能模块（components/pastlife/modules/）：**
- Shell.jsx - 应用外壳（导航、菜单）
- Home.jsx - 首页模块
- Upload.jsx - 上传模块
- Questions.jsx - 问题选择模块
- Generating.jsx - 生成中模块
- Preview.jsx - 预览模块
- Result.jsx - 结果模块
- Chat.jsx - 聊天模块
- Profile.jsx - 个人中心模块
- Membership.jsx - 会员中心模块
- Pricing.jsx - 价格页模块
- Archive.jsx - 档案模块

**自定义Hooks（components/pastlife/hooks/）：**
- useLang.js - 语言管理
- useArchive.js - 档案管理
- useChat.js - 聊天管理
- useGeneration.js - 生成任务管理
- usePayment.js - 支付管理

**工具函数（components/pastlife/utils/）：**
- normalizeUser.js - 用户数据规范化
- resolveArchiveImage.js - 图片推断
- getQuestions.js - 问题配置
- getChats.js - 聊天配置
- getPortraits.js - 图片配置

## 重构步骤

### 步骤1：创建目录结构
```bash
mkdir -p components/pastlife/shared
mkdir -p components/pastlife/modules
mkdir -p components/pastlife/hooks
mkdir -p components/pastlife/utils
```

### 步骤2：提取共享组件
- 读取原组件代码
- 识别共享组件边界
- 创建独立文件
- 更新导入路径

### 步骤3：拆分功能模块
- 识别模块边界（通过setPage切换）
- 提取模块组件代码
- 保持State在主组件
- 通过Props传递数据

### 步骤4：创建工具函数
- 提取纯函数到utils
- 更新导入路径
- 测试函数功能

### 步骤5：动态导入配置
```javascript
// 使用React.lazy动态导入
const Result = lazy(() => import('./modules/Result'));
const Chat = lazy(() => import('./modules/Chat'));
const Profile = lazy(() => import('./modules/Profile'));

// Suspense包裹
<Suspense fallback={<Loading />}>
  {page === 'result' && <Result {...resultProps} />}
</Suspense>
```

### 步骤6：更新主入口
- 创建index.jsx作为主入口
- 配置动态导入
- 测试整体功能

### 步骤7：Git提交
```bash
git add .
git commit -m "Phase8: 代码重构 - 模块化拆分巨型组件文件"
```

## 预期收益

**Bundle体积：**
- 原体积：148KB
- 预期减少：70%（约45KB）
- 首屏仅加载必要模块

**加载性能：**
- 首屏加载提升：60%
- TTI改善：2-3秒
- 按需加载非首屏模块

**开发效率：**
- 代码定位更快
- 协作冲突减少
- 维护成本降低50%

## 风险评估

**功能回归风险：** 中等
- 需充分测试各模块
- Props传递可能遗漏
- 动态导入配置错误

**协作冲突风险：** 高
- 大规模文件变动
- Import路径更新多
- 需团队协调

**性能提升：** 确定
- Bundle减少70%可验证
- 首屏加载改善可测量

## 测试计划

**测试1：功能回归测试**
- 测试首页加载
- 测试上传流程
- 测试生成流程
- 测试预览解锁
- 测试聊天功能
- 测试档案功能
- 测试会员功能

**测试2：性能测试**
- Chrome DevTools Network面板
- Bundle体积对比
- 首屏加载时间对比
- Lighthouse评分对比

**测试3：兼容性测试**
- Chrome浏览器测试
- Safari浏览器测试
- Firefox浏览器测试
- 移动端浏览器测试

## 工作量估算

**Day 1（2-3小时）：**
- 创建目录结构
- 提取共享组件
- 更新导入路径

**Day 2（4-5小时）：**
- 拆分功能模块
- 配置Props传递
- 测试模块功能

**Day 3（2-3小时）：**
- 配置动态导入
- 性能测试
- Git提交

**总计：** 8-11小时（分3天完成）

## 建议

**立即执行：**
- 创建共享组件（Button、SafeImage等）
- 创建目录结构
- Git提交初步进展

**后续执行：**
- 拆分功能模块（分2-3天完成）
- 配置动态导入
- 性能测试验证

**长期维护：**
- 添加单元测试
- 优化模块边界
- 添加文档说明

---

**状态：重构计划制定完成，建议渐进式执行。**