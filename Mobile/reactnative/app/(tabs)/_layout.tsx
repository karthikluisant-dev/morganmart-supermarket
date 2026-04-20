import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Bike, ClipboardList, Home, Package, ShoppingCart, User } from 'lucide-react-native';

import { HapticTab } from '@/components/haptic-tab';
import { colors, fonts } from '@/constants/brand';
import { useAuth } from '@/lib/auth-context';
import { useCart } from '@/lib/cart-store';
import { isRider, isStaff } from '@/lib/roles';

export default function TabLayout() {
  const totalQty = useCart((s) => s.totalQty());
  const { user } = useAuth();
  const staff = isStaff(user);
  const rider = isRider(user);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand[600],
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 11 },
        tabBarStyle: { borderTopColor: colors.divider },
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Shop',
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Cart',
          tabBarIcon: ({ color, size }) => (
            <View>
              <ShoppingCart size={size} color={color} />
              {totalQty > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{totalQty > 99 ? '99+' : totalQty}</Text>
                </View>
              ) : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Orders',
          tabBarIcon: ({ color, size }) => <Package size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="manage"
        options={{
          title: 'Manage',
          tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} />,
          href: staff ? '/manage' : null,
        }}
      />
      <Tabs.Screen
        name="rider"
        options={{
          title: 'Rider',
          tabBarIcon: ({ color, size }) => <Bike size={size} color={color} />,
          href: rider ? '/rider' : null,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="explore" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.brand[500],
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.white, fontFamily: fonts.bodyBold, fontSize: 10 },
});
