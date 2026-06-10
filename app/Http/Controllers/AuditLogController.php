<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\CashierShift;
use App\Models\Expense;
use App\Models\MenuItem;
use App\Models\Order;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;

class AuditLogController extends Controller
{
    private const SENSITIVE_KEYS = [
        'password',
        'password_confirmation',
        'remember_token',
        'session',
        'token',
    ];

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('view-audit-logs');

        $validated = $request->validate([
            'action' => ['nullable', 'string', 'max:120'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
            'auditable_type' => ['nullable', 'string', 'max:255'],
            'start_date' => ['nullable', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:start_date'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = AuditLog::query()
            ->with('user')
            ->latest('created_at')
            ->latest('id');

        if (! empty($validated['action'])) {
            $query->where('action', 'like', '%'.$validated['action'].'%');
        }

        if (! empty($validated['user_id'])) {
            $query->where('user_id', $validated['user_id']);
        }

        if (! empty($validated['auditable_type'])) {
            $query->where('auditable_type', $validated['auditable_type']);
        }

        if (! empty($validated['start_date'])) {
            $query->where('created_at', '>=', Carbon::parse($validated['start_date'])->startOfDay());
        }

        if (! empty($validated['end_date'])) {
            $query->where('created_at', '<', Carbon::parse($validated['end_date'])->addDay()->startOfDay());
        }

        $logs = $query->paginate($validated['per_page'] ?? 20);

        return response()->json([
            'data' => $logs->getCollection()->map(fn (AuditLog $log) => $this->formatAuditLog($log))->all(),
            'meta' => [
                'currentPage' => $logs->currentPage(),
                'lastPage' => $logs->lastPage(),
                'perPage' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    private function formatAuditLog(AuditLog $log): array
    {
        $entityLabel = $this->entityLabel($log->auditable_type);
        $entity = $entityLabel ? $entityLabel.' #'.$log->auditable_id : null;
        $actionLabel = $this->actionLabel($log->action);

        return [
            'id' => $log->id,
            'time' => $log->created_at?->toDateTimeString(),
            'actor' => $log->user?->name,
            'actor_name' => $log->user?->name,
            'actorName' => $log->user?->name,
            'actorId' => $log->user_id,
            'action' => $log->action,
            'action_label' => $actionLabel,
            'actionLabel' => $actionLabel,
            'entity' => $entity,
            'entity_label' => $entityLabel,
            'entityLabel' => $entityLabel,
            'auditableType' => $log->auditable_type,
            'auditableId' => $log->auditable_id,
            'ipAddress' => $log->ip_address,
            'userAgent' => $log->user_agent,
            'oldValues' => $this->sanitizeValues($log->old_values),
            'newValues' => $this->sanitizeValues($log->new_values),
        ];
    }

    private function entityLabel(?string $auditableType): ?string
    {
        return match ($auditableType) {
            Order::class => 'Order',
            User::class => 'Staff/User',
            MenuItem::class => 'Menu Item',
            CashierShift::class => 'Cashier Shift',
            Expense::class => 'Expense',
            StockMovement::class => 'Stock Movement',
            default => $auditableType ? class_basename($auditableType) : null,
        };
    }

    private function actionLabel(string $action): string
    {
        return str($action)
            ->replace(['.', '_'], ' ')
            ->headline()
            ->toString();
    }

    private function sanitizeValues(?array $values): ?array
    {
        if ($values === null) {
            return null;
        }

        $sanitized = [];

        foreach ($values as $key => $value) {
            if ($this->isSensitiveKey((string) $key)) {
                continue;
            }

            $sanitized[$key] = is_array($value) ? $this->sanitizeValues($value) : $value;
        }

        return $sanitized;
    }

    private function isSensitiveKey(string $key): bool
    {
        $normalized = strtolower($key);

        foreach (self::SENSITIVE_KEYS as $sensitiveKey) {
            if ($normalized === $sensitiveKey || str_contains($normalized, $sensitiveKey)) {
                return true;
            }
        }

        return false;
    }
}
