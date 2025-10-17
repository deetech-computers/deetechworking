// contexts/ComparisonContext.js
import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { supabase } from '../config/supabase';
import { useAuth } from './AuthContext';

const ComparisonContext = createContext();

const comparisonReducer = (state, action) => {
  switch (action.type) {
    case 'SET_COMPARISON_ITEMS':
      return { ...state, items: action.payload };
    case 'ADD_TO_COMPARISON':
      if (state.items.length >= 2) return state;
      if (state.items.find(item => item.id === action.payload.id)) return state;
      return { ...state, items: [...state.items, action.payload] };
    case 'REMOVE_FROM_COMPARISON':
      return { ...state, items: state.items.filter(item => item.id !== action.payload) };
    case 'CLEAR_COMPARISON':
      return { ...state, items: [] };
    case 'SET_LOADING':
      return { ...state, loading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload };
    default:
      return state;
  }
};

export const ComparisonProvider = ({ children }) => {
  const [state, dispatch] = useReducer(comparisonReducer, {
    items: [],
    loading: false,
    error: null
  });
  const { user } = useAuth();

  // Load comparison from database/session on mount
  useEffect(() => {
    loadComparison();
  }, [user]);

  const loadComparison = async () => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'SET_ERROR', payload: null });
      
      let comparisonData;
      
      if (user) {
        console.log('Loading comparison for user:', user.id);
        
        // Try to load from database with better error handling
        const { data, error } = await supabase
          .from('comparisons')
          .select('product_ids')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.warn('Error loading comparison from database:', error);
          
          // If it's a table/permission error, fallback to localStorage
          if (error.code === '406' || error.code === 'PGRST301' || error.code === '42P01') {
            console.log('Database error, falling back to localStorage');
            const saved = localStorage.getItem('deetech-comparison');
            comparisonData = saved ? { product_ids: JSON.parse(saved) } : null;
          } else {
            throw error;
          }
        } else {
          comparisonData = data;
        }
      } else {
        // Load from localStorage for guests
        const saved = localStorage.getItem('deetech-comparison');
        comparisonData = saved ? { product_ids: JSON.parse(saved) } : null;
      }

      if (comparisonData?.product_ids?.length > 0) {
        console.log('Loading product details for comparison:', comparisonData.product_ids);
        
        // Fetch product details
        const { data: products, error } = await supabase
          .from('products')
          .select('*')
          .in('id', comparisonData.product_ids);

        if (error) {
          console.error('Error loading product details:', error);
          // Don't throw, just continue with empty items
        } else {
          dispatch({ type: 'SET_COMPARISON_ITEMS', payload: products || [] });
        }
      } else {
        dispatch({ type: 'SET_COMPARISON_ITEMS', payload: [] });
      }
    } catch (error) {
      console.error('Error in loadComparison:', error);
      dispatch({ type: 'SET_ERROR', payload: error.message });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  const saveComparison = async (productIds) => {
    try {
      if (user) {
        console.log('Saving comparison to database for user:', user.id, 'Products:', productIds);
        
        // First, try to check if a record exists for this user
        const { data: existingRecord, error: checkError } = await supabase
          .from('comparisons')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();

        if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows returned
          console.warn('Error checking existing record:', checkError);
          throw checkError;
        }

        if (existingRecord) {
          // Update existing record
          const { error: updateError } = await supabase
            .from('comparisons')
            .update({ 
              product_ids: productIds,
              updated_at: new Date().toISOString()
            })
            .eq('user_id', user.id);

          if (updateError) throw updateError;
          console.log('Successfully updated comparison in database');
        } else {
          // Insert new record
          const { error: insertError } = await supabase
            .from('comparisons')
            .insert({
              user_id: user.id,
              product_ids: productIds
            });

          if (insertError) throw insertError;
          console.log('Successfully inserted comparison in database');
        }
        
      } else {
        // Save to localStorage for guests
        localStorage.setItem('deetech-comparison', JSON.stringify(productIds));
        console.log('Saved comparison to localStorage for guest');
      }
    } catch (error) {
      console.warn('Database save failed, falling back to localStorage:', error);
      
      // Always fallback to localStorage
      localStorage.setItem('deetech-comparison', JSON.stringify(productIds));
      console.log('Fell back to localStorage for comparison storage');
    }
  };

  const addToComparison = async (product) => {
    if (state.items.length >= 2) {
      throw new Error('You can only compare 2 products at a time');
    }

    if (state.items.find(item => item.id === product.id)) {
      throw new Error('Product is already in comparison');
    }

    const newItems = [...state.items, product];
    dispatch({ type: 'ADD_TO_COMPARISON', payload: product });
    
    const productIds = newItems.map(item => item.id);
    await saveComparison(productIds);
  };

  const removeFromComparison = async (productId) => {
    const newItems = state.items.filter(item => item.id !== productId);
    dispatch({ type: 'REMOVE_FROM_COMPARISON', payload: productId });
    
    const productIds = newItems.map(item => item.id);
    await saveComparison(productIds);
  };

  const clearComparison = async () => {
    dispatch({ type: 'CLEAR_COMPARISON' });
    
    if (user) {
      try {
        const { error } = await supabase
          .from('comparisons')
          .delete()
          .eq('user_id', user.id);
        
        if (error) {
          console.warn('Database delete failed, but continuing:', error);
        } else {
          console.log('Successfully cleared comparison from database');
        }
      } catch (error) {
        console.error('Error clearing from database:', error);
      }
    }
    
    // Always clear localStorage as fallback
    localStorage.removeItem('deetech-comparison');
    console.log('Cleared comparison from localStorage');
  };

  return (
    <ComparisonContext.Provider value={{
      comparisonItems: state.items,
      comparisonLoading: state.loading,
      comparisonError: state.error,
      addToComparison,
      removeFromComparison,
      clearComparison,
      canAddMore: state.items.length < 2
    }}>
      {children}
    </ComparisonContext.Provider>
  );
};

export const useComparison = () => {
  const context = useContext(ComparisonContext);
  if (!context) {
    throw new Error('useComparison must be used within a ComparisonProvider');
  }
  return context;
};