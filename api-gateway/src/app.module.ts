import {Module} from '@nestjs/common';
import {DatabaseModule} from './shared/db/database.module';
import {GatewayProxy} from './shared/http/gateway';
import {CatalogRouter} from './routers/catalog.router';
import {PaymentRouter} from './routers/payment.router';
@Module({imports:[DatabaseModule],controllers:[CatalogRouter,PaymentRouter],providers:[GatewayProxy]})
export class AppModule {}
