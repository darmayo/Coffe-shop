<?php

namespace App\Http\Controllers;

use Inertia\Inertia;
use Inertia\Response;

class PageController extends Controller
{
    public function pos(): Response
    {
        return Inertia::render('Home');
    }

    public function admin(): Response
    {
        return Inertia::render('Admin/Index');
    }

    public function profile(): Response
    {
        return Inertia::render('Profile');
    }
}
