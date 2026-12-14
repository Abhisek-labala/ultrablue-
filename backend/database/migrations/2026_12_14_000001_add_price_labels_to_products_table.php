<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (!Schema::hasColumn('products', 'price_label')) {
                $table->string('price_label', 150)->nullable()->after('distributor_price');
            }
            if (!Schema::hasColumn('products', 'rate_badge')) {
                $table->string('rate_badge', 100)->nullable()->after('price_label');
            }
        });
    }

    public function down(): void
    {
        Schema::table('products', function (Blueprint $table) {
            if (Schema::hasColumn('products', 'price_label')) {
                $table->dropColumn('price_label');
            }
            if (Schema::hasColumn('products', 'rate_badge')) {
                $table->dropColumn('rate_badge');
            }
        });
    }
};
