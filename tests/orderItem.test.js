process.env.NODE_ENV = 'test';
const { sequelize, OrderItem, Product, Category, User, Order } = require('../src/models');
const { SequelizeValidationError, SequelizeForeignKeyConstraintError } = require('sequelize');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Тесты для модели OrderItem', () => {

  test('9. отклоняет создание OrderItem с quantity = 0', async () => {
    const user = await User.create({ name: 'Юзер1', email: 'item1@test.com' });
    const cat = await Category.create({ name: 'КатI1', slug: 'cat-i1' });
    const prod = await Product.create({ name: 'ТоварI1', sku: 'sku-i1', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });

    await expect(OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 0, unitPrice: 100 }))
      .rejects.toThrow(SequelizeValidationError);
  });

  test('10. отклоняет создание OrderItem с несуществующим productId', async () => {
    const user = await User.create({ name: 'Юзер2', email: 'item2@test.com' });
    const order = await Order.create({ userId: user.id });

    await expect(OrderItem.create({ orderId: order.id, productId: 9999, quantity: 1, unitPrice: 100 }))
      .rejects.toThrow(SequelizeForeignKeyConstraintError);
  });

  test('22. User.findByPk с include orders и вложенным items возвращает все заказы пользователя', async () => {
    const user = await User.create({ name: 'Юзер3', email: 'item3@test.com' });
    const cat = await Category.create({ name: 'КатI2', slug: 'cat-i2' });
    const prod = await Product.create({ name: 'ТоварI2', sku: 'sku-i2', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 2, unitPrice: 100 });

    const foundUser = await User.findByPk(user.id, {
      include: [{
        model: Order,
        as: 'orders',
        include: [{ model: OrderItem, as: 'items' }]
      }]
    });

    expect(foundUser.orders.length).toBe(1);
    expect(foundUser.orders[0].items.length).toBe(1);
  });

});