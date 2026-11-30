<?php

namespace App\Services;

use App\Models\Registration;
use Illuminate\Support\Facades\Mail;
use Throwable;

class TicketMail
{
    public static function send(Registration $registration, bool $promoted = false): bool
    {
        $event = $registration->event;
        $link = rtrim(config('app.url'), '/').'/tickets?code='.rawurlencode($registration->ticket_code);
        $status = $registration->status === 'waitlisted'
            ? 'You joined the waitlist. A confirmed ticket is required for entry.'
            : ($promoted ? 'Your waitlist spot was promoted. Your ticket is confirmed.' : 'Your ticket is confirmed.');
        $start = $event->starts_at->format('M j, Y g:i A');
        $end = $event->ends_at->format('M j, Y g:i A');
        $seat = $registration->seat ? "Seat: {$registration->seat}\n" : '';
        $body = "Hello {$registration->full_name},\n\n{$status}\n\n{$event->title}\n{$event->venue}\n{$start} to {$end} PHT\nAdmission: Free\n{$seat}Ticket code: {$registration->ticket_code}\n\nOpen your ticket with the email you registered with:\n{$link}";

        $subject = ($promoted ? 'Waitlist promotion' : 'EntryPass registration').' | '.$event->title;
        $mailer = config('mail.default');
        if (app()->isProduction() && $mailer !== 'smtp') {
            error_log('EntryPass ticket email skipped: Production MAIL_MAILER is not smtp.');
            return false;
        }

        try {
            $qr = in_array($registration->status, ['confirmed', 'checked_in'], true)
                ? TicketQr::png($registration->ticket_code) : null;
            $sent = Mail::send(['html' => 'emails.ticket', 'raw' => $body],
                compact('registration', 'status', 'event', 'start', 'end', 'link', 'qr'),
                function ($message) use ($registration, $subject) {
                    $message->to($registration->email)->subject($subject);
                });
            if ($mailer === 'smtp') {
                error_log($sent === null
                    ? 'EntryPass ticket email skipped before SMTP submission.'
                    : 'EntryPass ticket email accepted by SMTP.');
            }
            return $sent !== null && !in_array($mailer, ['array', 'log'], true);
        } catch (Throwable $error) {
            // The registration is already committed. Report delivery failure without inviting a duplicate booking.
            if ($mailer === 'smtp') {
                // Symfony exposes the SMTP reply code without requiring us to log its response body.
                error_log('EntryPass SMTP delivery failed: '.$error::class.' (code '.$error->getCode().')');
                return false;
            }

            report($error);
            return false;
        }
    }
}
