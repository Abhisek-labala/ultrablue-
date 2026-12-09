<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class ShiftReconciliationController extends Controller
{
    public function index(Request $request)
    {
        $query = DB::table('shift_reconciliations');

        if ($request->filled('operator_name')) {
            $query->where('operator_name', 'ILIKE', '%' . $request->query('operator_name') . '%');
        }
        if ($request->filled('reconcile_date')) {
            $query->where('reconcile_date', $request->query('reconcile_date'));
        }

        $records = $query->orderBy('created_at', 'desc')->limit(50)->get();

        return response()->json([
            'success' => true,
            'data' => $records,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'reconcile_date' => 'nullable|date',
            'location_id' => 'nullable|string|max:64',
            'location_name' => 'nullable|string|max:150',
            'operator_name' => 'required|string|max:120',
            'bills_count' => 'required|integer|min:0',
            'total_revenue' => 'required|numeric|min:0',
            'cash_amount' => 'nullable|numeric|min:0',
            'upi_amount' => 'nullable|numeric|min:0',
            'bank_amount' => 'nullable|numeric|min:0',
            'credit_amount' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ]);

        $nowIst = Carbon::now('Asia/Kolkata');
        $reconcileDate = $validated['reconcile_date'] ?? $nowIst->toDateString();

        $existingQuery = DB::table('shift_reconciliations')
            ->where('reconcile_date', $reconcileDate)
            ->where('operator_name', $validated['operator_name']);

        if (!empty($validated['location_id'])) {
            $existingQuery->where('location_id', $validated['location_id']);
        }

        $existing = $existingQuery->first();

        $amounts = [
            'location_id' => $validated['location_id'] ?? null,
            'location_name' => $validated['location_name'] ?? 'Central Plant Depot',
            'bills_count' => (int) $validated['bills_count'],
            'total_revenue' => round((float) $validated['total_revenue'], 2),
            'cash_amount' => round((float) ($validated['cash_amount'] ?? 0), 2),
            'upi_amount' => round((float) ($validated['upi_amount'] ?? 0), 2),
            'bank_amount' => round((float) ($validated['bank_amount'] ?? 0), 2),
            'credit_amount' => round((float) ($validated['credit_amount'] ?? 0), 2),
            'notes' => $validated['notes'] ?? null,
            'status' => 'SETTLED',
            'updated_at' => $nowIst->toDateTimeString(),
        ];

        if ($existing) {
            DB::table('shift_reconciliations')
                ->where('id', $existing->id)
                ->update($amounts);

            $updated = DB::table('shift_reconciliations')->where('id', $existing->id)->first();

            return response()->json([
                'success' => true,
                'updated' => true,
                'message' => 'Shift reconciliation updated successfully.',
                'data' => $updated,
            ], 200);
        }

        $id = (string) Str::uuid();
        $code = 'REC-' . $nowIst->format('Ymd') . '-' . strtoupper(Str::random(4));

        $record = array_merge($amounts, [
            'id' => $id,
            'reconcile_code' => $code,
            'reconcile_date' => $reconcileDate,
            'operator_name' => $validated['operator_name'],
            'created_at' => $nowIst->toDateTimeString(),
        ]);

        DB::table('shift_reconciliations')->insert($record);

        return response()->json([
            'success' => true,
            'updated' => false,
            'message' => 'Shift reconciliation saved successfully.',
            'data' => $record,
        ], 201);
    }
}
