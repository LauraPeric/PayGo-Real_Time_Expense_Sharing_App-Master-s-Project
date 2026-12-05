import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTrips } from "../context/TripsContext";
import { COLORS } from "../constants/colors";
import { Ionicons } from "@expo/vector-icons";

export default function GroupSettingsScreen({ route, navigation }: any) {
  const { tripId } = route.params;
  const { trips, addMemberToTrip } = useTrips();

  const [newMember, setNewMember] = useState("");

  const trip = trips.find((t) => t.id === tripId);

  if (!trip) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Grupa nije pronađena.</Text>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.linkText}>Natrag</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const totalExpenses = trip.expenses.reduce((sum, e) => sum + e.amount, 0);
  const perMemberShare =
    trip.members.length > 0 ? totalExpenses / trip.members.length : 0;

  const handleAddMember = () => {
    const clean = newMember.trim().replace(/^@/, "");
    if (!clean) {
      Alert.alert("Greška", "Unesi korisničko ime.");
      return;
    }
    const ok = addMemberToTrip(trip.id, clean);
    if (!ok) {
      Alert.alert("Info", "Korisnik je već u grupi.");
      return;
    }
    setNewMember("");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          activeOpacity={0.75}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.textChat} />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          Postavke grupe
        </Text>

        <View style={styles.headerRightSpacer} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.groupName}>{trip.name}</Text>
        {trip.description ? (
          <Text style={styles.groupDesc}>{trip.description}</Text>
        ) : null}

        {/* dodavanje clana */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Dodaj člana</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="npr. marko99"
              placeholderTextColor={COLORS.textHint}
              autoCapitalize="none"
              autoCorrect={false}
              value={newMember}
              onChangeText={setNewMember}
            />
            <TouchableOpacity style={styles.smallBtn} onPress={handleAddMember}>
              <Text style={styles.smallBtnText}>Dodaj</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* stanje po clanu */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Stanje po članu</Text>
          <Text style={styles.summaryLine}>
            Ukupno troškova:{" "}
            <Text style={styles.bold}>
              {totalExpenses.toFixed(2)} {trip.currency}
            </Text>
          </Text>
          {trip.members.map((member) => (
            <View key={member} style={styles.memberRow}>
              <Text style={styles.memberName}>@{member}</Text>
              <Text style={styles.memberShare}>
                {perMemberShare.toFixed(2)} {trip.currency}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: "600",
  },
  scroll: {
    padding: 20,
    paddingBottom: 36,
  },
  groupName: {
    fontSize: 24,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  groupDesc: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 14,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  summaryLine: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 10,
  },
  bold: {
    fontWeight: "700",
    color: COLORS.textPrimary,
  },
  memberRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  memberName: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: "600",
  },
  memberShare: {
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: "700",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  smallBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
  },
  smallBtnText: {
    color: COLORS.textWhite,
    fontWeight: "700",
    fontSize: 13,
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 17,
    fontWeight: "700",
    color: COLORS.textChat,
  },
  headerRightSpacer: {
    width: 34,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: "center",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderChat,
    gap: 10,
  },
});
