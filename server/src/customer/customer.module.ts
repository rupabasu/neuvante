import { Module } from '@nestjs/common';
import { WishlistModule } from './wishlist/wishlist.module';
import { ProfileModule } from './profile/profile.module';
import { OrdersModule } from './orders/orders.module';
import { ContactModule } from './contact/contact.module';

@Module({
  imports: [
    WishlistModule,
    ProfileModule,
    OrdersModule,
    ContactModule,
  ],
})
export class CustomerModule {}
