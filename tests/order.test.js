process.env.NODE_ENV = 'test';
const { sequelize, Order, OrderItem, Product, Category, User } = require('../src/models');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Тесты для модели Order', () => {

  test('13. удаление заказа каскадно удаляет его позиции', async () => {
    const user = await User.create({ name: 'Юзер1', email: 'order1@test.com' });
    const cat = await Category.create({ name: 'Кат1', slug: 'cat-ord-1' });
    const prod = await Product.create({ name: 'Товар1', sku: 'sku-ord-1', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });

    await order.destroy();
    
    const count = await OrderItem.count({ where: { orderId: order.id } });
    expect(count).toBe(0);
  });

  test('21. Order.findAll с include items и product возвращает полную структуру', async () => {
    const user = await User.create({ name: 'Юзер2', email: 'order2@test.com' });
    const cat = await Category.create({ name: 'Кат2', slug: 'cat-ord-2' });
    const prod = await Product.create({ name: 'Супер Товар', sku: 'sku-ord-2', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 5, unitPrice: 100 });

    const orders = await Order.findAll({
      include: [{
        model: OrderItem,
        as: 'items',
        include: [{ model: Product, as: 'product' }]
      }]
    });

    expect(orders[0].items[0].product.name).toBe('Супер Товар');
    expect(orders[0].items[0].quantity).toBe(5);
  });

});