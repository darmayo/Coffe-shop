<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use Illuminate\Console\Command;

class AuditPruneCommand extends Command
{
    protected $signature = 'audit:prune';

    protected $description = 'Delete audit logs older than the configured retention period.';

    public function handle(): int
    {
        $retentionDays = (int) config('audit.retention_days', 180);

        if ($retentionDays <= 0) {
            $this->info('Audit log pruning skipped because retention is disabled.');

            return self::SUCCESS;
        }

        $cutoff = now()->subDays($retentionDays);
        $deleted = AuditLog::query()
            ->where('created_at', '<', $cutoff)
            ->delete();

        $this->info("Deleted {$deleted} audit log(s) older than {$retentionDays} day(s).");

        return self::SUCCESS;
    }
}
