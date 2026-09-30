import { Module } from '@nestjs/common';
import { ProductsModule } from './products/products.module';
import { CategoriesModule } from './categories/categories.module';
import { UsersModule } from './users/users.module';
import { CouponsModule } from './coupons/coupons.module';
import { OrdersModule } from './orders/orders.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ContactModule } from './contact/contact.module';
import { FaqsModule } from './faqs/faqs.module';
import { FragranceAttributesModule } from './fragrance-attributes/fragrance-attributes.module';
import { BrandsModule } from './brands/brands.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ExpensesModule } from './expenses/expenses.module';
import { DecantConfigsModule } from './decant-configs/decant-configs.module';
import { LotsModule } from './lots/lots.module';
import { FinanceModule } from './finance/finance.module';
import { DuesModule } from './dues/dues.module';

@Module({
  imports: [
    ProductsModule,
    CategoriesModule,
    UsersModule,
    CouponsModule,
    OrdersModule,
    ReviewsModule,
    ContactModule,
    FaqsModule,
    FragranceAttributesModule,
    BrandsModule,
    DashboardModule,
    ExpensesModule,
    DecantConfigsModule,
    LotsModule,
    FinanceModule,
    DuesModule,
  ]
})
export class AdminModule {}

