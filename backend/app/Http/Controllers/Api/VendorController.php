<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class VendorController extends Controller
{
    /**
     * List all Vendor accounts with purchase and sales summary metrics.
     */
    public function index()
    {
        $hasPurchasesTable = Schema::hasTable('vendor_purchases');
        $hasSalesTable = Schema::hasTable('vendor_sales');

        $vendors = User::where('role', User::ROLE_VENDOR)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($user) use ($hasPurchasesTable, $hasSalesTable) {
                $purchaseCount = $hasPurchasesTable
                    ? DB::table('vendor_purchases')->where('vendor_user_id', $user->id)->count()
                    : 0;

                $totalPurchases = $hasPurchasesTable
                    ? DB::table('vendor_purchases')->where('vendor_user_id', $user->id)->sum('grand_total')
                    : 0;

                $salesCount = $hasSalesTable
                    ? DB::table('vendor_sales')->where('vendor_user_id', $user->id)->count()
                    : 0;

                $totalSales = $hasSalesTable
                    ? DB::table('vendor_sales')->where('vendor_user_id', $user->id)->sum('grand_total')
                    : 0;

                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'phone' => $user->phone,
                    'businessName' => $user->organization,
                    'status' => $user->status,
                    'totalPurchases' => $purchaseCount,
                    'totalPurchaseAmount' => (float) $totalPurchases,
                    'totalSales' => $salesCount,
                    'totalSalesAmount' => (float) $totalSales,
                    'joinedDate' => $user->created_at ? $user->created_at->format('Y-m-d') : date('Y-m-d'),
                ];
            });

        return response()->json([
            'success' => true,
            'data' => $vendors,
        ]);
    }

    /**
     * Admin creates a new Vendor account (ACTIVE immediately by default).
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|min:3|max:100',
            'email' => 'required|email|max:150|unique:users,email',
            'phone' => 'required|string|min:10|max:20',
            'businessName' => 'nullable|string|max:200',
            'organization' => 'nullable|string|max:200',
            'password' => 'required|string|min:4',
            'status' => 'nullable|string|in:ACTIVE,PENDING,SUSPENDED',
        ]);

        $businessName = $request->input('businessName') ?? $request->input('organization') ?? $validated['name'];

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'role' => User::ROLE_VENDOR,
            'phone' => trim($validated['phone']),
            'organization' => trim($businessName),
            'status' => $validated['status'] ?? 'ACTIVE',
        ]);

        return response()->json([
            'success' => true,
            'message' => "Vendor account created successfully for {$user->name}.",
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'businessName' => $user->organization,
                'status' => $user->status,
            ],
        ], 201);
    }

    /**
     * Admin approves, suspends, or rejects a Vendor account.
     */
    public function updateStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:ACTIVE,PENDING,SUSPENDED,REJECTED',
        ]);

        $user = User::where('id', $id)->where('role', User::ROLE_VENDOR)->first();

        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Vendor not found.'], 404);
        }

        $user->status = $validated['status'];
        $user->save();

        return response()->json([
            'success' => true,
            'message' => "Vendor {$user->name} status updated to {$validated['status']}.",
        ]);
    }

    /**
     * Reset Vendor login password / PIN.
     */
    public function resetPin(Request $request, $id)
    {
        $validated = $request->validate([
            'newPin' => 'required|string|min:4',
        ]);

        $user = User::where('id', $id)->where('role', User::ROLE_VENDOR)->first();

        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Vendor not found.'], 404);
        }

        $user->password = Hash::make($validated['newPin']);
        $user->save();

        return response()->json([
            'success' => true,
            'message' => "Access PIN/password for {$user->name} has been reset successfully.",
        ]);
    }
}
