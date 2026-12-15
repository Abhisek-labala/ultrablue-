<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendor_inventories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignId('vendor_user_id')->constrained('users')->onDelete('cascade');
            $table->foreignUuid('variant_id')->constrained('product_pack_variants')->onDelete('restrict');
            $table->integer('purchased_qty')->default(0);
            $table->integer('sold_qty')->default(0);
            $table->integer('available_qty')->default(0);
            $table->timestamps();

            $table->unique(['vendor_user_id', 'variant_id'], 'vendor_inventories_vendor_variant_unique');
        });

        // Backfill inventory from any existing vendor purchases and sales
        $purchased = DB::table('vendor_purchase_items')
            ->join('vendor_purchases', 'vendor_purchase_items.purchase_id', '=', 'vendor_purchases.id')
            ->select(
                'vendor_purchases.vendor_user_id',
                'vendor_purchase_items.variant_id',
                DB::raw('SUM(vendor_purchase_items.quantity) as total_qty')
            )
            ->groupBy('vendor_purchases.vendor_user_id', 'vendor_purchase_items.variant_id')
            ->get();

        $soldMap = [];
        $sold = DB::table('vendor_sale_items')
            ->join('vendor_sales', 'vendor_sale_items.sale_id', '=', 'vendor_sales.id')
            ->select(
                'vendor_sales.vendor_user_id',
                'vendor_sale_items.variant_id',
                DB::raw('SUM(vendor_sale_items.quantity) as total_qty')
            )
            ->groupBy('vendor_sales.vendor_user_id', 'vendor_sale_items.variant_id')
            ->get();

        foreach ($sold as $s) {
            $soldMap[$s->vendor_user_id . '_' . $s->variant_id] = (int) $s->total_qty;
        }

        $seen = [];
        foreach ($purchased as $p) {
            $key = $p->vendor_user_id . '_' . $p->variant_id;
            $seen[$key] = true;
            $pQty = (int) $p->total_qty;
            $sQty = $soldMap[$key] ?? 0;
            DB::table('vendor_inventories')->insert([
                'id' => (string) Str::uuid(),
                'vendor_user_id' => $p->vendor_user_id,
                'variant_id' => $p->variant_id,
                'purchased_qty' => $pQty,
                'sold_qty' => $sQty,
                'available_qty' => max(0, $pQty - $sQty),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_inventories');
    }
};
