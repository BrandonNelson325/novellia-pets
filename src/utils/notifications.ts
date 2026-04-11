import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleVaccineReminder(
  petName: string,
  vaccineName: string,
  dueDate: Date
): Promise<string | null> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return null;

  const now = new Date();
  if (dueDate <= now) return null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `Vaccination Reminder`,
      body: `${petName} is due for their ${vaccineName} vaccine.`,
      data: { type: 'vaccine_reminder', petName, vaccineName },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: dueDate,
    },
  });

  return id;
}

export async function cancelNotification(notificationId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(notificationId);
}

export async function cancelAllNotifications(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

export function getNextVaccineDate(dateAdministered: string, intervalDays: number = 365): Date {
  const date = new Date(dateAdministered);
  date.setDate(date.getDate() + intervalDays);
  return date;
}
