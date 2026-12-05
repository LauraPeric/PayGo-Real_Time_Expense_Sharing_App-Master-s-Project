import { useState, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
  ScrollView,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTrips } from "../context/TripsContext";
import { Trip, Currency } from "../types/index";
import { COLORS } from "../constants/colors";

const CURRENCIES: Currency[] = ["EUR", "USD"];
const ACTION_WIDTH = 164;

function SwipeableTripCard({
  item,
  onOpen,
  onArchive,
  onDelete,
}: {
  item: Trip;
  onOpen: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const cardWidth = Dimensions.get("window").width - 48;
  const totalExpenses = item.expenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <View style={styles.swipeContainer}>
      <ScrollView
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        bounces={false}
        decelerationRate="fast"
        snapToOffsets={[0, ACTION_WIDTH]}
        snapToEnd={false}
      >
        <View style={[styles.swipeRow, { width: cardWidth + ACTION_WIDTH }]}>
          <TouchableOpacity
            style={[styles.tripCard, { width: cardWidth }]}
            activeOpacity={0.85}
            onPress={onOpen}
          >
            <View style={styles.tripCardTop}>
              <Text style={styles.tripName}>{item.name}</Text>
              <Text style={styles.tripCurrency}>{item.currency}</Text>
            </View>

            {item.description ? (
              <Text style={styles.tripDescription}>{item.description}</Text>
            ) : null}

            <View style={styles.tripCardBottom}>
              <Text style={styles.tripMeta}>
                👥 {item.members.length}{" "}
                {item.members.length === 1 ? "član" : "članova"}
              </Text>
              <Text style={styles.tripTotal}>
                {totalExpenses.toFixed(2)} {item.currency}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={styles.swipeActions}>
            <TouchableOpacity
              style={styles.archiveActionBtn}
              activeOpacity={0.85}
              onPress={onArchive}
            >
              <Text style={styles.actionBtnText}>
                {item.archived ? "Vrati" : "Arhiviraj"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteActionBtn}
              activeOpacity={0.85}
              onPress={onDelete}
            >
              <Text style={styles.actionBtnText}>Obriši</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

export default function HomeScreen({ navigation }: any) {
  const { trips, archiveTrip, deleteTrip } = useTrips();

  const [showArchived, setShowArchived] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [tripName, setTripName] = useState("");
  const [description, setDescription] = useState("");
  const [currency, setCurrency] = useState<Currency>("EUR");
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const visibleTrips = useMemo(
    () => trips.filter((t) => Boolean(t.archived) === showArchived),
    [trips, showArchived],
  );

  const handleStartDraftTrip = () => {
    if (!tripName.trim()) {
      Alert.alert("Greška", "Unesi naziv putovanja ili grupe.");
      return;
    }

    const draft = {
      name: tripName.trim(),
      description: description.trim(),
      currency,
    };

    setTripName("");
    setDescription("");
    setCurrency("EUR");
    setDropdownOpen(false);
    setModalVisible(false);

    navigation.navigate("AddMembers", { draftTrip: draft });
  };

  const closeModal = () => {
    setDropdownOpen(false);
    setModalVisible(false);
  };

  const confirmDeleteTrip = (trip: Trip) => {
    Alert.alert("Obriši grupu", `Želiš li trajno obrisati "${trip.name}"?`, [
      { text: "Odustani", style: "cancel" },
      {
        text: "Obriši",
        style: "destructive",
        onPress: () => deleteTrip(trip.id),
      },
    ]);
  };

  const renderTripCard = ({ item }: { item: Trip }) => (
    <SwipeableTripCard
      item={item}
      onOpen={() => navigation.navigate("TripDetails", { tripId: item.id })}
      onArchive={() => archiveTrip(item.id)}
      onDelete={() => confirmDeleteTrip(item)}
    />
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.logo}>PayGo</Text>
      </View>

      <View style={styles.titleContainer}>
        <Text style={styles.title}>Moja putovanja</Text>
        <Text style={styles.subtitle}>
          Sva tvoja putovanja na jednom mjestu. Povuci ulijevo za arhiviranje
          ili brisanje.
        </Text>

        <View style={styles.filterRow}>
          <TouchableOpacity
            style={[styles.filterBtn, !showArchived && styles.filterBtnActive]}
            onPress={() => setShowArchived(false)}
          >
            <Text
              style={[
                styles.filterText,
                !showArchived && styles.filterTextActive,
              ]}
            >
              Aktivna
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterBtn, showArchived && styles.filterBtnActive]}
            onPress={() => setShowArchived(true)}
          >
            <Text
              style={[
                styles.filterText,
                showArchived && styles.filterTextActive,
              ]}
            >
              Arhivirana
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {visibleTrips.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>{showArchived ? "🗂️" : "✈️"}</Text>
          <Text style={styles.emptyTitle}>
            {showArchived
              ? "Nema arhiviranih putovanja"
              : "Još nemaš putovanja"}
          </Text>
          <Text style={styles.emptyText}>
            {showArchived
              ? "Arhivirane grupe pojavit će se ovdje."
              : "Kreiraj svoju prvu grupu i počni jednostavno dijeliti troškove."}
          </Text>
        </View>
      ) : (
        <FlatList
          data={visibleTrips}
          keyExtractor={(item) => item.id}
          renderItem={renderTripCard}
          contentContainerStyle={styles.listContent}
        />
      )}

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Text style={styles.addButtonText}>+</Text>
      </TouchableOpacity>

      {/* kreiranje novog chata */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Novo putovanje</Text>
            <Text style={styles.modalSubtitle}>
              Unesi osnovne podatke i dodaj članove — grupa se kreira kad
              nastaviš u chat.
            </Text>

            <Text style={styles.label}>Naziv putovanja / grupe</Text>
            <TextInput
              style={styles.input}
              placeholder="npr. Zimovanje na Jahorini"
              placeholderTextColor={COLORS.textHint}
              value={tripName}
              onChangeText={setTripName}
            />

            <Text style={styles.label}>Opis</Text>
            <TextInput
              style={styles.input}
              placeholder="npr. Vikend ekipa, apartman i ski pass"
              placeholderTextColor={COLORS.textHint}
              value={description}
              onChangeText={setDescription}
            />

            <Text style={styles.label}>Valuta</Text>
            <View style={styles.dropdownWrapper}>
              <TouchableOpacity
                style={styles.dropdownButton}
                onPress={() => setDropdownOpen((prev) => !prev)}
                activeOpacity={0.8}
              >
                <Text style={styles.dropdownSelectedText}>{currency}</Text>
                <Text style={styles.dropdownArrow}>
                  {dropdownOpen ? "▲" : "▼"}
                </Text>
              </TouchableOpacity>

              {dropdownOpen && (
                <View style={styles.dropdownMenu}>
                  {CURRENCIES.map((curr) => (
                    <TouchableOpacity
                      key={curr}
                      style={[
                        styles.dropdownOption,
                        currency === curr && styles.dropdownOptionActive,
                      ]}
                      onPress={() => {
                        setCurrency(curr);
                        setDropdownOpen(false);
                      }}
                    >
                      <Text
                        style={[
                          styles.dropdownOptionText,
                          currency === curr && styles.dropdownOptionTextActive,
                        ]}
                      >
                        {curr === "EUR" ? "EUR (€)" : "USD ($)"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={closeModal}
              >
                <Text style={styles.cancelButtonText}>Odustani</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleStartDraftTrip}
              >
                <Text style={styles.saveButtonText}>Dalje</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 15,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logo: {
    fontSize: 27,
    fontWeight: "bold",
    color: COLORS.primary,
  },
  titleContainer: {
    paddingHorizontal: 24,
    marginTop: 10,
    marginBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 7,
  },
  filterRow: {
    flexDirection: "row",
    backgroundColor: COLORS.switcherTrack,
    padding: 3,
    borderRadius: 10,
    marginTop: 12,
    alignSelf: "flex-start",
  },
  filterBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  filterBtnActive: {
    backgroundColor: COLORS.surface,
  },
  filterText: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textMuted,
  },
  filterTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingBottom: 50,
  },
  emptyIcon: {
    fontSize: 65,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
    gap: 12,
  },
  swipeContainer: {
    borderRadius: 16,
    overflow: "hidden",
  },
  swipeRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  tripCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  swipeActions: {
    width: ACTION_WIDTH,
    flexDirection: "row",
    gap: 8,
    paddingLeft: 8,
  },
  archiveActionBtn: {
    flex: 1,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  deleteActionBtn: {
    flex: 1,
    backgroundColor: COLORS.danger,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 6,
  },
  actionBtnText: {
    color: COLORS.textWhite,
    fontSize: 12.5,
    fontWeight: "700",
  },
  tripCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  tripName: {
    fontSize: 18,
    fontWeight: "bold",
    color: COLORS.textPrimary,
    flex: 1,
  },
  tripCurrency: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tripDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  tripCardBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  tripMeta: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  tripTotal: {
    fontSize: 15,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  addButton: {
    position: "absolute",
    right: 25,
    bottom: 24,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
  },
  addButtonText: {
    color: COLORS.textWhite,
    fontSize: 35,
    fontWeight: "300",
    marginTop: -3,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginBottom: 14,
  },
  dropdownWrapper: {
    marginBottom: 18,
  },
  dropdownButton: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  dropdownSelectedText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textPrimary,
  },
  dropdownArrow: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  dropdownMenu: {
    marginTop: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderInput,
    borderRadius: 12,
    overflow: "hidden",
  },
  dropdownOption: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  dropdownOptionActive: {
    backgroundColor: COLORS.primarySoft,
  },
  dropdownOptionText: {
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  dropdownOptionTextActive: {
    color: COLORS.primary,
    fontWeight: "700",
  },
  modalButtons: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceMuted,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    color: COLORS.textButtonMuted,
    fontWeight: "bold",
  },
  saveButton: {
    flex: 1,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: COLORS.textWhite,
    fontWeight: "bold",
  },
});
