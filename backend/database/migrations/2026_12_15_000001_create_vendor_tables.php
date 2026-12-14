<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendor_purchases', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('purchase_number', 60)->unique();
            $table->foreignId('vendor_user_id')->constrained('users')->onDelete('cascade');
            $table->string('vendor_name', 150);
            $table->string('supplier_bill_no', 100)->nullable();
            $table->decimal('subtotal', 14, 2);
            $table->decimal('discount_amount', 14, 2)->default(0.00);
            $table->decimal('taxable_amount', 14, 2);
            $table->decimal('cgst_amount', 14, 2)->default(0.00);
            $table->decimal('sgst_amount', 14, 2)->default(0.00);
            $table->decimal('grand_total', 14, 2);
            $table->string('payment_method', 50)->default('UPI');
            $table->string('payment_ref', 100)->nullable();
            $table->string('payment_status', 50)->default('PAID');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('vendor_purchase_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('purchase_id')->constrained('vendor_purchases')->onDelete('cascade');
            $table->foreignUuid('variant_id')->constrained('product_pack_variants')->onDelete('restrict');
            $table->string('batch_number', 60)->nullable();
            $table->integer('quantity');
            $table->decimal('unit_price', 12, 2);
            $table->decimal('line_total', 14, 2);
            $table->timestamps();
        });

        Schema::create('vendor_sales', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('sale_number', 60)->unique();
            $table->foreignId('vendor_user_id')->constrained('users')->onDelete('cascade');
            $table->string('vendor_name', 150);
            $table->string('customer_name', 150);
            $table->string('customer_phone', 20);
            $table->string('vehicle_number', 40);
            $table->decimal('subtotal', 14, 2);
            $table->decimal('discount_amount', 14, 2)->default(0.00);
            $table->decimal('taxable_amount', 14, 2);
            $table->decimal('cgst_amount', 14, 2)->default(0.00);
            $table->decimal('sgst_amount', 14, 2)->default(0.00);
            $table->decimal('grand_total', 14, 2);
            $table->string('payment_method', 50)->default('UPI');
            $table->string('payment_ref', 100)->nullable();
            $table->string('payment_status', 50)->default('PAID');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('vendor_sale_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('sale_id')->constrained('vendor_sales')->onDelete('cascade');
            $table->foreignUuid('variant_id')->constrained('product_pack_variants')->onDelete('restrict');
            $table->string('batch_number', 60)->nullable();
            $table->integer('quantity');
            $table->decimal('unit_price', 12, 2);
            $table->decimal('line_total', 14, 2);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_sale_items');
        Schema::dropIfExists('vendor_sales');
        Schema::dropIfExists('vendor_purchase_items');
        Schema::dropIfExists('vendor_purchases');
    }
};
