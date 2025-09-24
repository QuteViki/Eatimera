// App.js
// Meal Reminder — Expo React Native (Expo)
// - Jednostavan primjer aplikacije koja reminder-a korisnika na svakih 2.5 ili 3 sata
// - Napravljeno za Expo (najlakši put da počneš)
// - Kako koristiti: u projektu pokreni `expo start`.

/*
  README (kratko)
  1) Instalacija (ako nemaš):
     - Node.js
     - npm ili yarn
     - npx create-expo-app meal-reminder
     - cd meal-reminder
     - expo install expo-notifications @react-native-async-storage/async-storage
  2) Pokretanje: `expo start` i test na uređaju ili emulatoru
  3) Za produkciju: buildaj sa EAS ili `expo build` (pogledaj Expo dokumentaciju)

  Napomene / ograničenja:
  - Zakazane lokalne notifikacije obično rade i kad je aplikacija zatvorena; međutim neke situacije (npr. reboot uređaja) mogu zahtijevati ponovno raspoređivanje notifikacija pri pokretanju uređaja.
  - Na Androidu s novijim verzijama potrebno je tražiti POST_NOTIFICATIONS dozvolu (Expo će tražiti automatski pri upitu za permision).
*/

import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Button,
  TouchableOpacity,
  Platform,
  Alert,
  StyleSheet,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

// Postavi ponašanje notifikacije kada je aplikacija u prvom planu
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export default function App() {
  const [intervalHours, setIntervalHours] = useState(2.5); // 2.5 ili 3
  const [scheduledId, setScheduledId] = useState(null);
  const [nextTrigger, setNextTrigger] = useState(null);

  useEffect(() => {
    (async () => {
      // Zatraži dozvole za notifikacije
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== "granted") {
        Alert.alert(
          "Dozvola potrebna",
          "Daj dozvolu za notifikacije kako bi aplikacija mogla zvati alarm."
        );
      }

      // Učitaj postojeću zakazanu notifikaciju iz lokalne pohrane
      const savedId = await AsyncStorage.getItem("@scheduled_notification_id");
      const savedInterval = await AsyncStorage.getItem("@interval_hours");
      const savedNext = await AsyncStorage.getItem("@next_trigger");
      if (savedInterval) setIntervalHours(parseFloat(savedInterval));
      if (savedId) setScheduledId(savedId);
      if (savedNext) setNextTrigger(new Date(savedNext));
    })();
  }, []);

  // Pomoćna: pretvori sate u sekunde
  const hoursToSeconds = (h) => Math.round(h * 3600);

  // Zakazivanje ponavljajuće notifikacije
  const scheduleReminder = async (hours) => {
    // ako već postoji, otkaži prije novog rasporeda
    if (scheduledId) {
      try {
        await Notifications.cancelScheduledNotificationAsync(scheduledId);
      } catch (e) {
        /* ignore */
      }
    }

    const seconds = hoursToSeconds(hours);

    const trigger = {
      seconds: seconds,
      repeats: true,
    };

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Vrijeme za jesti",
        body: `Podsjetnik: jedeš svakih ${hours} sati. Klikni za više.`,
        sound: true,
        priority: Notifications.AndroidNotificationPriority.HIGH,
      },
      trigger,
    });

    const next = new Date(Date.now() + seconds * 1000);

    await AsyncStorage.setItem("@scheduled_notification_id", id);
    await AsyncStorage.setItem("@interval_hours", String(hours));
    await AsyncStorage.setItem("@next_trigger", next.toISOString());

    setScheduledId(id);
    setNextTrigger(next);

    Alert.alert(
      "Zakazano",
      `Podsjetnik će se oglasiti prvi put oko ${next.toLocaleString()}`
    );
  };

  const cancelReminder = async () => {
    if (!scheduledId) return Alert.alert("Nema zakazane notifikacije");
    try {
      await Notifications.cancelScheduledNotificationAsync(scheduledId);
      await AsyncStorage.removeItem("@scheduled_notification_id");
      await AsyncStorage.removeItem("@next_trigger");
      setScheduledId(null);
      setNextTrigger(null);
      Alert.alert("Otkaženo", "Podsjetnik je otkazan.");
    } catch (e) {
      Alert.alert("Greška", "Nešto je pošlo po zlu pri otkazivanju.");
    }
  };

  const onStartPress = async () => {
    await scheduleReminder(intervalHours);
  };

  const onToggleInterval = async () => {
    // prebacujemo između 2.5 i 3 sati
    const next = intervalHours === 2.5 ? 3 : 2.5;
    setIntervalHours(next);
    await AsyncStorage.setItem("@interval_hours", String(next));

    // Ako već radi, ponovno zakazati sa novim intervalom
    if (scheduledId) {
      await scheduleReminder(next);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Eatimera</Text>

      <View style={styles.row}>
        <Text style={styles.label}>Interval:</Text>
        <TouchableOpacity
          onPress={onToggleInterval}
          style={styles.intervalButton}
        >
          <Text style={styles.intervalText}>{intervalHours} sati</Text>
          <Text style={styles.small}> (dodirni za promjenu)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.buttons}>
        <Button title="Započni" onPress={onStartPress} />
        <View style={{ height: 12 }} />
        <Button title="Zaustavi" color="#b84461ff" onPress={cancelReminder} />
      </View>

      <View style={{ marginTop: 24 }}>
        <Text>Trenutno zakazano: {scheduledId ? "Da" : "Ne"}</Text>
        <Text>
          Sljedeći alarm:{" "}
          {nextTrigger ? nextTrigger.toLocaleString() : "nije postavljeno"}
        </Text>
      </View>

      <View style={{ marginTop: 24 }}>
        <Text style={styles.hint}>
          Napomena: ako resetiraš uređaj ili deinstaliraš aplikaciju, možda će
          biti potrebno ponovno podesiti notifikacije.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: "flex-start" },
  title: { fontSize: 28, fontWeight: "700", marginBottom: 16 },
  row: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  label: { fontSize: 16, marginRight: 12 },
  intervalButton: { padding: 8 },
  intervalText: { fontSize: 18, fontWeight: "600" },
  small: { fontSize: 12, color: "#31664aff" },
  buttons: { width: 180 },
  hint: { fontSize: 12, color: "#385e32ff" },
  backgroundColor: "#e8dec5ff",
});
