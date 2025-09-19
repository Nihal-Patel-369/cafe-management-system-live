import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import MenuItemForm from './MenuItemForm';
import MenuItemCard from './MenuItemCard';

interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  available: boolean;
  image?: string;
  menu_id: string;
  cafe_id: string;
}

interface Menu {
  id: string;
  title: string;
  is_active: boolean;
  cafe_id: string;
  logo_url?: string;
}

export default function MenuManagement() {
  const { profile } = useAuth();
  const [menus, setMenus] = useState<Menu[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);

  const fetchMenuData = async () => {
    if (!profile?.cafe_id) return;

    try {
      // Fetch menus
      const { data: menusData, error: menusError } = await supabase
        .from('menus')
        .select('*')
        .eq('cafe_id', profile.cafe_id)
        .order('created_at', { ascending: false });

      if (menusError) throw menusError;
      setMenus(menusData || []);

      // Fetch menu items
      const { data: itemsData, error: itemsError } = await supabase
        .from('menu_items')
        .select('*')
        .eq('cafe_id', profile.cafe_id)
        .order('created_at', { ascending: false });

      if (itemsError) throw itemsError;
      setMenuItems(itemsData || []);
    } catch (error) {
      console.error('Error fetching menu data:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch menu data',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const createDefaultMenu = async () => {
    if (!profile?.cafe_id) return;

    try {
      const { data, error } = await supabase
        .from('menus')
        .insert({
          title: 'Main Menu',
          cafe_id: profile.cafe_id,
          is_active: true
        })
        .select()
        .single();

      if (error) throw error;
      setMenus([data]);
      
      toast({
        title: 'Success',
        description: 'Default menu created!'
      });
    } catch (error) {
      console.error('Error creating menu:', error);
      toast({
        title: 'Error',
        description: 'Failed to create menu',
        variant: 'destructive'
      });
    }
  };

  const handleItemSaved = () => {
    setShowItemForm(false);
    setEditingItem(null);
    fetchMenuData();
  };

  const handleEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setShowItemForm(true);
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      setMenuItems(menuItems.filter(item => item.id !== itemId));
      toast({
        title: 'Success',
        description: 'Menu item deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete menu item',
        variant: 'destructive'
      });
    }
  };

  useEffect(() => {
    fetchMenuData();
  }, [profile?.cafe_id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const activeMenu = menus.find(menu => menu.is_active);

  return (
    <div className="space-y-6">
      {!activeMenu ? (
        <Card>
          <CardHeader>
            <CardTitle>No Menu Found</CardTitle>
            <CardDescription>
              Create your first menu to start adding items
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={createDefaultMenu}>
              Create Default Menu
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold">{activeMenu.title}</h2>
              <p className="text-muted-foreground">
                {menuItems.length} items in menu
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <Button 
                variant="outline"
                onClick={() => window.location.href = '/cafe-owner?tab=menu-settings'}
                className="text-sm"
              >
                Menu Settings
              </Button>
              <Button 
                onClick={() => setShowItemForm(true)}
                className="flex items-center gap-2 text-sm"
              >
                <Plus className="h-4 w-4" />
                Add Menu Item
              </Button>
            </div>
          </div>

          {showItemForm && (
            <Card>
              <CardHeader>
                <CardTitle>
                  {editingItem ? 'Edit Menu Item' : 'Add New Menu Item'}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <MenuItemForm
                  menuId={activeMenu.id}
                  editingItem={editingItem}
                  onSave={handleItemSaved}
                  onCancel={() => {
                    setShowItemForm(false);
                    setEditingItem(null);
                  }}
                />
              </CardContent>
            </Card>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {menuItems.map((item) => (
              <MenuItemCard
                key={item.id}
                item={item}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
              />
            ))}
          </div>

          {menuItems.length === 0 && (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground mb-4">
                  No menu items yet. Add your first item to get started!
                </p>
                <Button onClick={() => setShowItemForm(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Menu Item
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}