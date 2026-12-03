process.env.NODE_ENV = 'test';
const { sequelize, User, Order, Category, Product, OrderItem } = require('../src/models');
const { SequelizeValidationError, SequelizeUniqueConstraintError } = require('sequelize');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Тесты для модели User', () => {

  test('1. создаёт пользователя с валидными данными и возвращает id', async () => {
    const user = await User.create({ name: 'Иван', email: 'ivan@test.com' });
    expect(user.id).toBeDefined();
    expect(user.role).toBe('customer');
  });

  test('2. отклоняет создание пользователя с невалидным email', async () => {
    await expect(User.create({ name: 'Иван', email: 'bad-email' }))
      .rejects.toThrow(SequelizeValidationError);
  });

  test('3. отклоняет создание пользователя с дублирующимся email', async () => {
    await User.create({ name: 'Иван', email: 'dup@test.com' });
    await expect(User.create({ name: 'Петр', email: 'dup@test.com' }))
      .rejects.toThrow(SequelizeUniqueConstraintError);
  });

  test('11. удаление пользователя каскадно удаляет его заказы', async () => {
    const user = await User.create({ name: 'Иван', email: 'u1@test.com' });
    await Order.create({ userId: user.id });
    await Order.create({ userId: user.id });

    await user.destroy();
    const count = await Order.count({ where: { userId: user.id } });
    expect(count).toBe(0);
  });

  test('12. удаление пользователя каскадно удаляет заказы и их позиции', async () => {
    const user = await User.create({ name: 'Иван', email: 'u2@test.com' });
    const cat = await Category.create({ name: 'КатU', slug: 'cat-u1' });
    const prod = await Product.create({ name: 'ТоварU', sku: 'sku-u1', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });

    await user.destroy();
    
    expect(await Order.count()).toBe(0);
    expect(await OrderItem.count()).toBe(0);
  });

  test('15. удаление заказа одного пользователя не затрагивает заказы другого', async () => {
    const user1 = await User.create({ name: 'Юзер1', email: 'user1@test.com' });
    const user2 = await User.create({ name: 'Юзер2', email: 'user2@test.com' });
    
    const order1 = await Order.create({ userId: user1.id });
    const order2 = await Order.create({ userId: user2.id });

    await order1.destroy();
    
    const count = await Order.count({ where: { id: order2.id } });
    expect(count).toBe(1);
  });

});