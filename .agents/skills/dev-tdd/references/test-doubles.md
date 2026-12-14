# 何时使用模拟

只在**系统边界**使用模拟：

- 外部 API，例如支付、邮件等
- 数据库，有时可以，但优先使用测试数据库
- 时间与随机性
- 文件系统，有时可以

不要模拟：

- 自己的类或模块
- 内部协作者
- 任何由你控制的内容

## 为可模拟性设计

在系统边界，设计容易模拟的接口：

**1. 使用依赖注入**

把外部依赖传入，而不是在内部创建：

```typescript
// 容易模拟
function processPayment(order, paymentClient) {
  return paymentClient.charge(order.total);
}

// 难以模拟
function processPayment(order) {
  const client = new StripeClient(process.env.STRIPE_KEY);
  return client.charge(order.total);
}
```

**2. 优先使用 SDK 式接口，而不是通用请求函数**

为每个外部操作创建特定函数，而不是使用一个带条件逻辑的通用函数：

```typescript
// 好：每个函数都可以独立模拟
const api = {
  getUser: (id) => fetch(`/users/${id}`),
  getOrders: (userId) => fetch(`/users/${userId}/orders`),
  createOrder: (data) => fetch('/orders', { method: 'POST', body: data }),
};

// 坏：模拟时必须在模拟函数内部加入条件逻辑
const api = {
  fetch: (endpoint, options) => fetch(endpoint, options),
};
```

SDK 方式意味着：
- 每个模拟返回一种特定形状
- 测试准备中没有条件逻辑
- 更容易看出测试实际调用哪些端点
- 每个端点都有类型安全

## 防止模拟漂移

先记录依赖版本和可核实的边界，用授权脱敏的响应、官方说明、类型定义或契约测试校准。类型能约束字段形状，无法单独证明写入、顺序和异常时机。让同一组契约在可控真实实现和替身上各跑一遍，覆盖成功、部分完成、取消和失败。预期值使用规格或独立演算的样例。

- 合约规定成功必须有非空回执，替身只返回 `{ok:true}`。即使调用者忽略回执，契约仍应失败。
- 调用者按 `AbortError` 处理取消，替身却抛普通网络错误。核实错误类型、原因、是否重试以及调用时机。
- 写接口承诺成功后能按键读回。只记调用次数的空写方法无法证明这一点。用隔离存储读回数据，重复请求再检查幂等承诺。

契约变化时先确认哪一版在运行，分别修正替身或调用者。没有证据时明确哪些行为只是推测，不能靠扩宽替身把失败变绿。
