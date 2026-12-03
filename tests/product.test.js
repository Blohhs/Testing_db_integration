process.env.NODE_ENV = 'test';
const { sequelize, Product, Category, User, Order, OrderItem } = require('../src/models');
const { SequelizeValidationError, SequelizeForeignKeyConstraintError } = require('sequelize');

beforeAll(async () => {
  await sequelize.sync({ force: true });
});

afterAll(async () => {
  await sequelize.close();
});

describe('Тесты для модели Product', () => {

  test('5. отклоняет создание продукта с отрицательной ценой', async () => {
    const cat = await Category.create({ name: 'Кат1', slug: 'cat-1' });
    await expect(Product.create({ name: 'Товар1', sku: 'sku-1', price: -10, categoryId: cat.id }))
      .rejects.toThrow(SequelizeValidationError);
  });

  test('6. отклоняет создание продукта с отрицательным stock', async () => {
    const cat = await Category.create({ name: 'Кат2', slug: 'cat-2' });
    await expect(Product.create({ name: 'Товар2', sku: 'sku-2', price: 100, stock: -5, categoryId: cat.id }))
      .rejects.toThrow(SequelizeValidationError);
  });

  test('7. создаёт продукт с валидной категорией и корректно связывает', async () => {
    const cat = await Category.create({ name: 'Кат3', slug: 'cat-3' });
    const prod = await Product.create({ name: 'Товар3', sku: 'sku-3', price: 100, categoryId: cat.id });
    expect(prod.categoryId).toBe(cat.id);
  });

  test('8. отклоняет создание продукта с несуществующим categoryId', async () => {
    await expect(Product.create({ name: 'Товар4', sku: 'sku-4', price: 100, categoryId: 9999 }))
      .rejects.toThrow(SequelizeForeignKeyConstraintError);
  });

  test('18. нельзя удалить товар, который присутствует в заказе', async () => {
    const user = await User.create({ name: 'Юзер1', email: 'restrict1@test.com' });
    const cat = await Category.create({ name: 'Кат4', slug: 'cat-4' });
    const prod = await Product.create({ name: 'Товар5', sku: 'sku-5', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });

    await expect(prod.destroy()).rejects.toThrow(SequelizeForeignKeyConstraintError);
  });

  test('19. можно удалить товар, который не входит ни в один заказ', async () => {
    const cat = await Category.create({ name: 'Кат5', slug: 'cat-5' });
    const prod = await Product.create({ name: 'Товар6', sku: 'sku-6', price: 100, categoryId: cat.id });

    await prod.destroy();
    const count = await Product.count({ where: { id: prod.id } });
    expect(count).toBe(0);
  });

  test('20. удаление заказа снимает RESTRICT с товара', async () => {
    const user = await User.create({ name: 'Юзер2', email: 'restrict2@test.com' });
    const cat = await Category.create({ name: 'Кат6', slug: 'cat-6' });
    const prod = await Product.create({ name: 'Товар7', sku: 'sku-7', price: 100, categoryId: cat.id });
    const order = await Order.create({ userId: user.id });
    
    await OrderItem.create({ orderId: order.id, productId: prod.id, quantity: 1, unitPrice: 100 });

    await order.destroy();
    await prod.destroy();

    const count = await Product.count({ where: { id: prod.id } });
    expect(count).toBe(0);
  });

  test('24. Product.findAll с active: false возвращает только неактивные товары', async () => {
    const cat = await Category.create({ name: 'Кат7', slug: 'cat-7' });
    
    await Product.create({ name: 'Активный', sku: 'sku-8', price: 100, active: true, categoryId: cat.id });
    await Product.create({ name: 'Неактивный', sku: 'sku-9', price: 100, active: false, categoryId: cat.id });

    const inactive = await Product.findAll({ where: { active: false } });
    
    expect(inactive.length).toBe(1);
    expect(inactive[0].name).toBe('Неактивный');
  });

});