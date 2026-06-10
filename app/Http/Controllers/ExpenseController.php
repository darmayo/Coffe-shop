<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Services\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class ExpenseController extends Controller
{
    public function __construct(private readonly AuditLogger $auditLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('manage-expenses');

        $expenses = Expense::query()
            ->with('user')
            ->latest('expense_date')
            ->limit(100)
            ->get();

        return response()->json([
            'data' => $expenses->map(fn (Expense $expense) => $this->formatExpense($expense))->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        Gate::authorize('manage-expenses');

        $expense = Expense::create([
            ...$this->validated($request),
            'user_id' => $request->user()->id,
        ]);

        $this->auditLogger->log($request, 'expense.created', $expense, null, $expense->fresh()->toArray());

        return response()->json([
            'data' => $this->formatExpense($expense->fresh('user')),
        ], 201);
    }

    public function update(Request $request, Expense $expense): JsonResponse
    {
        Gate::authorize('manage-expenses');

        $oldValues = $expense->toArray();
        $expense->update($this->validated($request));

        $this->auditLogger->log($request, 'expense.updated', $expense, $oldValues, $expense->fresh()->toArray());

        return response()->json([
            'data' => $this->formatExpense($expense->fresh('user')),
        ]);
    }

    public function destroy(Request $request, Expense $expense): JsonResponse
    {
        Gate::authorize('manage-expenses');

        $oldValues = $expense->toArray();
        $expense->delete();

        $this->auditLogger->log($request, 'expense.deleted', $expense, $oldValues, null);

        return response()->json(status: 204);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'cashier_shift_id' => ['nullable', 'exists:cashier_shifts,id'],
            'category' => ['required', 'string', 'max:80'],
            'description' => ['nullable', 'string', 'max:1000'],
            'amount' => ['required', 'integer', 'min:1', 'max:999999999'],
            'expense_date' => ['required', 'date'],
        ]);
    }

    private function formatExpense(Expense $expense): array
    {
        return [
            'id' => $expense->id,
            'category' => $expense->category,
            'description' => $expense->description,
            'amount' => $expense->amount,
            'expenseDate' => $expense->expense_date->toDateString(),
            'user' => $expense->user?->name,
            'cashierShiftId' => $expense->cashier_shift_id,
        ];
    }
}
