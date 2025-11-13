import cron from 'node-cron';
import { Appointment } from '../models/appointment.model.js';

/**
 * Finds all appointments that are 'SCHEDULED' but their appointmentTime is in the past,
 * and updates their status to 'COMPLETED'.
 */
const updatePastAppointments = async () => {
    console.log('Running cron job to update past appointment statuses...');
    try {
        const now = new Date();

        // Find appointments where the status is SCHEDULED and the scheduled time is before the current time
        const result = await Appointment.updateMany(
            { 
                status: 'SCHEDULED', 
                appointmentTime: { $lt: now } 
            }, 
            { 
                $set: { status: 'COMPLETED' } 
            }
        );

        if (result.modifiedCount > 0) {
            console.log(`Successfully updated ${result.modifiedCount} appointments to COMPLETED.`);
        } else {
            console.log('No appointments required an update.');
        }
    } catch (error) {
        console.error('Error running appointment status update cron job:', error);
    }
};

/**
 * Initializes and starts the cron job.
 * The schedule '/5 * * * *' means "run this task every 5 minutes".
 **/
const initializeAppointmentUpdater = () => {
    console.log('✅ Initializing appointment status updater to run every 5 minutes...');
    
    // Run the job immediately once on startup to catch any missed updates
    updatePastAppointments();

    cron.schedule('*/5 * * * *', updatePastAppointments, {
        scheduled: true,
        timezone: "Asia/Kathmandu" // IMPORTANT: Set to your server's timezone
    });
};

export { initializeAppointmentUpdater };