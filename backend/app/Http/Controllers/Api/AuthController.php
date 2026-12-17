<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use App\Models\User;
use App\Services\JwtService;

class AuthController extends Controller
{
    /**
     * Strictly Authenticate User against PostgreSQL Database and Issue Signed JWT Token
     */
    public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'email' => 'required|email',
            'password' => 'required|string|min:4',
            'role' => 'nullable|string|in:admin,operator,distributor,vendor'
        ], [
            'email.required' => 'Email address is required.',
            'email.email' => 'Please enter a valid email format (e.g. name@domain.com).',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must be at least 4 characters long.'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors()
            ], 422);
        }

        $email = strtolower(trim($request->input('email')));
        $password = $request->input('password');
        $requestedRole = $request->input('role');

        // 1. Strictly Query PostgreSQL `public.users` Table
        $user = User::where('email', $email)->first();

        if (!$user) {
            return response()->json([
                'status' => 'error',
                'message' => "No account found with email '{$email}'. Please check your spelling or register a new account."
            ], 404);
        }

        // 2. Strict Password Validation
        if (!Hash::check($password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Incorrect password. Please verify your credentials and try again.'
            ], 401);
        }

        // 3. Strict Role Matching Check
        if ($requestedRole && $user->role !== $requestedRole) {
            $userRoleUpper = strtoupper($user->role);
            $requestedRoleUpper = strtoupper($requestedRole);
            return response()->json([
                'status' => 'error',
                'message' => "Role Permission Mismatch: Your account is registered as [{$userRoleUpper}], but you attempted to sign into the [{$requestedRoleUpper}] portal. Please click the {$userRoleUpper} tab above."
            ], 403);
        }

        // 4. Strict Account Status Check
        $statusUpper = strtoupper((string) ($user->status ?? 'ACTIVE'));
        if (in_array($statusUpper, ['PENDING', 'PENDING_REVIEW', 'PENDING_APPROVAL'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Pending for account activation. Your account is awaiting Admin approval.'
            ], 403);
        }
        if (!in_array($statusUpper, ['ACTIVE', 'APPROVED'])) {
            return response()->json([
                'status' => 'error',
                'message' => 'Your account is currently suspended or inactive. Please contact plant dispatch.'
            ], 403);
        }

        // 5. Issue Signed RFC 7519 JWT Token
        $payload = [
            'sub' => (string) $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'title' => User::ROLE_LABELS[$user->role] ?? 'User',
            'organization' => $user->organization,
            'assignedDepot' => $user->organization,
            'assigned_depot' => $user->organization,
            'stationDepot' => $user->organization,
            'phone' => $user->phone,
            'permissions' => [$user->role]
        ];

        $token = JwtService::generateToken($payload, 86400 * 7); // 7 days token

        return response()->json([
            'status' => 'success',
            'message' => "Authenticated successfully! Welcome, {$user->name}",
            'token' => $token,
            'user' => $payload
        ], 200);
    }

    /**
     * Strictly Register New Distributor or Sales Operator into PostgreSQL `public.users` & Issue JWT
     */
    public function register(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'fullName' => 'required|string|min:3|max:100',
            'email' => 'required|email|max:150',
            'password' => 'required|string|min:6|max:100',
            'role' => 'required|string|in:operator,distributor,vendor',
            'companyName' => 'required|string|min:3|max:150',
            'phone' => 'required|string|min:10|max:20',
            'gstin' => 'nullable|string|max:30',
            'location' => 'nullable|string|max:150'
        ], [
            'fullName.required' => 'Full Name is required (min 3 characters).',
            'email.required' => 'Email address is required.',
            'email.email' => 'Please provide a valid email address.',
            'password.required' => 'Password is required.',
            'password.min' => 'Password must contain at least 6 characters.',
            'companyName.required' => 'Company Name or Operating Station is required.',
            'phone.required' => 'A valid contact mobile number is required.'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 'error',
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors()
            ], 422);
        }

        $role = $request->input('role');
        $fullName = trim($request->input('fullName'));
        $email = strtolower(trim($request->input('email')));
        $password = $request->input('password');
        $companyName = trim($request->input('companyName'));
        $phone = trim($request->input('phone'));
        $gstin = strtoupper(trim($request->input('gstin', '')));
        $location = trim($request->input('location', 'Bhadrak Industrial Estate, Odisha'));

        // Strict GSTIN Format & Uniqueness Check for Distributors
        if ($role === 'distributor') {
            if (empty($gstin) || !preg_match('/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/i', $gstin)) {
                return response()->json([
                    'status' => 'error',
                    'message' => 'Please enter a valid 15-character GSTIN (e.g. 21AABCU9603R1ZM).'
                ], 422);
            }

            $existingGst = DB::table('distributor_profiles')
                ->whereRaw('UPPER(gstin) = ?', [$gstin])
                ->first();
            if ($existingGst) {
                return response()->json([
                    'status' => 'error',
                    'message' => "A distributor with GSTIN '{$gstin}' is already registered. Please sign in or contact Admin."
                ], 409);
            }
        }

        // Strict Uniqueness Check in PostgreSQL
        $existingUser = User::where('email', $email)->first();
        if ($existingUser) {
            return response()->json([
                'status' => 'error',
                'message' => "An account with email '{$email}' already exists. Please switch to the Sign In tab."
            ], 409);
        }

        // 1. Create User in PostgreSQL `public.users` Table (Pending Admin Approval)
        $user = User::create([
            'name' => $fullName,
            'email' => $email,
            'password' => Hash::make($password),
            'role' => $role,
            'phone' => $phone,
            'organization' => $companyName,
            'status' => 'PENDING'
        ]);

        // 2. If Distributor, also insert into `distributor_profiles`
        if ($role === 'distributor') {
            $territoryState = 'Odisha';
            $territoryCity = $location ?: 'Bhadrak';
            $gstRec = null;
            $rawGstData = [];
            if (!empty($gstin)) {
                $gstRec = DB::table('gst_records')->where('gstin', $gstin)->first();
                if ($gstRec) {
                    if ($gstRec->state) $territoryState = $gstRec->state;
                    if ($gstRec->district) $territoryCity = $gstRec->district;
                    if (!empty($gstRec->raw_data)) $rawGstData = json_decode($gstRec->raw_data, true);
                }
            }

            DB::table('distributor_profiles')->insertOrIgnore([
                'id' => (string) Str::uuid(),
                'company_name' => $companyName,
                'contact_person' => $fullName,
                'phone' => $phone,
                'email' => $email,
                'gstin' => $gstin,
                'territory_city' => $territoryCity,
                'territory_state' => $territoryState,
                'address' => $request->input('address', $gstRec?->address ?? null),
                'business_type' => $request->input('business_type', $rawGstData['constitution'] ?? ($gstRec?->taxpayer_type ?? null)),
                'registration_date' => $request->input('registration_date', $gstRec?->registration_date ?? null),
                'pan_no' => $request->input('pan_no', $gstRec?->pan ?? (!empty($gstin) ? substr($gstin, 2, 10) : null)),
                'pincode' => $request->input('pincode', $gstRec?->pincode ?? null),
                'gst_status' => $request->input('gst_status', $gstRec?->status ?? 'Active'),
                'discount_tier' => 'Authorized Partner',
                'credit_limit' => 500000.00,
                'account_status' => 'PENDING_REVIEW',
                'created_at' => now(),
                'updated_at' => now()
            ]);
        }

        return response()->json([
            'status' => 'pending',
            'pending_approval' => true,
            'message' => "Registration submitted for {$fullName}! Pending for account activation — an Admin must approve your account before you can log in."
        ], 201);
    }

    /**
     * Validate JWT Token & Return Current User Profile
     */
    public function me(Request $request)
    {
        $authHeader = $request->header('Authorization');
        if (!$authHeader || !preg_match('/Bearer\s(\S+)/', $authHeader, $matches)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Authorization header with Bearer token is required'
            ], 401);
        }

        $token = $matches[1];
        $payload = JwtService::validateToken($token);

        if (!$payload) {
            return response()->json([
                'status' => 'error',
                'message' => 'Invalid or expired JWT token'
            ], 401);
        }

        if (!empty($payload['sub'])) {
            $dbUser = User::find($payload['sub']);
            if ($dbUser) {
                $payload['organization'] = $dbUser->organization;
                $payload['assignedDepot'] = $dbUser->organization;
                $payload['assigned_depot'] = $dbUser->organization;
                $payload['stationDepot'] = $dbUser->organization;
                $payload['status'] = $dbUser->status;
            }
        }

        return response()->json([
            'status' => 'success',
            'user' => $payload
        ], 200);
    }

    /**
     * Logout / Invalidate Session Acknowledgment
     */
    public function logout(Request $request)
    {
        return response()->json([
            'status' => 'success',
            'message' => 'Session logged out successfully'
        ], 200);
    }
}
