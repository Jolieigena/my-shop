import {Module} from '@nestjs/common';
import {DatabaseModule} from './shared/db/database.module';
import {PaymentModule} from './modules/payment/payment.module';
import {RefundModule} from './modules/refund/refund.module';
@Module({imports:[DatabaseModule,PaymentModule,RefundModule]})
export class AppModule {}
