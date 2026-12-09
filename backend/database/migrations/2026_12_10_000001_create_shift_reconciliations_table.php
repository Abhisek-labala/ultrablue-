<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('shift_reconciliations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('reconcile_code', 60)->unique();
            $table->date('reconcile_date');
            $table->uuid('location_id')->nullable();
            $table->string('location_name', 150)->nullable();
            $table->string('operator_name', 120);
            $table->integer('bills_count')->default(0);
            $table->decimal('total_revenue', 14, 2)->default(0);
            $table->decimal('cash_amount', 14, 2)->default(0);
            $table->decimal('upi_amount', 14, 2)->default(0);
            $table->decimal('bank_amount', 14, 2)->default(0);
            $table->decimal('credit_amount', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->string('status', 40)->default('SETTLED');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('shift_reconciliations');
    }
};
