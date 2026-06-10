<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Inertia\Response;

class StaffController extends Controller
{
    public function __construct(private readonly AuditLogger $auditLogger)
    {
    }

    public function index(Request $request): Response
    {
        Gate::authorize('view-staff');

        return Inertia::render('Staff', [
            'staff' => $this->staffRows(),
            'roles' => User::ROLES,
            'canManageAdmins' => $request->user()->isAdmin(),
        ]);
    }

    public function apiIndex(): JsonResponse
    {
        Gate::authorize('view-staff');

        return response()->json([
            'data' => $this->staffRows(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manage-staff');

        $validated = $this->validated($request);

        if (! $request->user()->isAdmin() && $validated['role'] === User::ROLE_ADMIN) {
            abort(403);
        }

        $user = User::create([
            ...$validated,
            'password' => Hash::make($validated['password']),
            'is_active' => $request->boolean('is_active', true),
        ]);

        $this->auditLogger->log($request, 'user.created', $user, null, $user->fresh()->toArray());

        return response()->json([
            'data' => $this->formatUser($user),
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        Gate::authorize('manage-staff');

        $this->authorizeStaffChange($request, $user);

        $validated = $this->validated($request, $user);

        if (! $request->user()->isAdmin() && ($validated['role'] ?? $user->role) === User::ROLE_ADMIN) {
            abort(403);
        }

        if ($request->user()->is($user) && array_key_exists('role', $validated) && $validated['role'] !== $user->role) {
            abort(403);
        }

        if ($request->user()->is($user) && array_key_exists('is_active', $validated) && ! $validated['is_active']) {
            abort(403);
        }

        $oldValues = $user->toArray();
        $data = collect($validated)->except('password')->all();

        if (! empty($validated['password'])) {
            $data['password'] = Hash::make($validated['password']);
        }

        $user->update($data);

        $action = $oldValues['role'] !== $user->role ? 'user.role_updated' : 'user.updated';
        $this->auditLogger->log($request, $action, $user, $oldValues, $user->fresh()->toArray());

        return response()->json([
            'data' => $this->formatUser($user),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        Gate::authorize('manage-staff');

        $this->authorizeStaffChange($request, $user);

        if ($request->user()->is($user)) {
            abort(403);
        }

        $oldValues = $user->toArray();
        $user->forceFill(['is_active' => false])->save();

        $this->auditLogger->log($request, 'user.deactivated', $user, $oldValues, $user->fresh()->toArray());

        return response()->json([
            'data' => $this->formatUser($user),
        ]);
    }

    private function validated(Request $request, ?User $user = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => [
                'required',
                'string',
                'lowercase',
                'email',
                'max:255',
                Rule::unique(User::class)->ignore($user),
            ],
            'role' => ['required', Rule::in(User::ROLES)],
            'is_active' => ['sometimes', 'boolean'],
            'password' => [$user ? 'nullable' : 'required', 'confirmed', Rules\Password::defaults()],
        ]);
    }

    private function authorizeStaffChange(Request $request, User $target): void
    {
        if (! $request->user()->isAdmin() && $target->isAdmin()) {
            abort(403);
        }
    }

    private function staffRows(): array
    {
        return User::query()
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => $this->formatUser($user))
            ->all();
    }

    private function formatUser(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'isActive' => $user->is_active,
            'status' => $user->is_active ? 'Active' : 'Inactive',
            'lastActive' => $user->updated_at?->diffForHumans() ?? '-',
        ];
    }
}
