<?php

namespace App\Http\Controllers;

use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AdminOperationsController extends Controller
{
    public function __invoke(): Response
    {
        Gate::authorize('view-reports');

        return Inertia::render('Admin/Operations');
    }
}
