import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, List, Progress } from 'antd';
import {
  DollarOutlined,
  ShoppingCartOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FireOutlined
} from '@ant-design/icons';
import request from '../utils/request';

function Dashboard() {
  const [statistics, setStatistics] = useState({
    totalRevenue: 0,
    orderCount: 0,
    completedCount: 0,
    pendingCount: 0,
    pendingPayment: 0,
    newOrders: 0,
    preparing: 0,
    ready: 0,
    topDishes: []
  });
  const [recentOrders, setRecentOrders] = useState([]);

  useEffect(() => {
    loadStatistics();
    loadRecentOrders();
    const interval = setInterval(() => {
      loadStatistics();
      loadRecentOrders();
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const loadStatistics = async () => {
    try {
      const response = await request.get('/orders/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  };

  const loadRecentOrders = async () => {
    try {
      const response = await request.get('/orders');
      const orderList = response.data.orders || response.data;
      setRecentOrders(orderList.slice(0, 10));
    } catch (error) {
      console.error('加载订单失败:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending_payment: 'orange',
      pending: 'blue',
      confirmed: 'cyan',
      preparing: 'purple',
      ready: 'gold',
      served: 'green',
      completed: 'green',
      cancelled: 'red',
      refunded: 'red'
    };
    return colors[status] || 'default';
  };

  const getStatusText = (status) => {
    const texts = {
      pending_payment: '待支付',
      pending: '待接单',
      confirmed: '已接单',
      preparing: '制作中',
      ready: '待上餐',
      served: '已上餐',
      completed: '已完成',
      cancelled: '已取消',
      refunded: '已退款'
    };
    return texts[status] || status;
  };

  const orderColumns = [
    {
      title: '订单编号',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
    },
    {
      title: '桌台',
      dataIndex: 'tableNumber',
      key: 'tableNumber',
      render: (text) => `${text}号桌`,
    },
    {
      title: '金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (text) => `¥${text.toFixed(2)}`,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const color = getStatusColor(status);
        const text = getStatusText(status);
        return <span style={{ color }}>{text}</span>;
      },
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
    },
  ];

  const maxDishQuantity = statistics.topDishes && statistics.topDishes.length > 0 
    ? Math.max(...statistics.topDishes.map(d => d.quantity)) 
    : 0;

  return (
    <div>
      <div className="page-title">数据概览</div>
      
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日营业额"
              value={statistics.totalRevenue}
              precision={2}
              prefix={<DollarOutlined />}
              suffix="元"
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日订单数"
              value={statistics.orderCount}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已完成订单"
              value={statistics.completedCount}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理订单"
              value={statistics.pendingCount}
              prefix={<ClockCircleOutlined />}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="实时订单状态" size="small">
            <Row gutter={16}>
              <Col span={6}>
                <Statistic
                  title="待支付"
                  value={statistics.pendingPayment || 0}
                  valueStyle={{ color: '#fa8c16', fontSize: 20 }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="新订单"
                  value={statistics.newOrders || 0}
                  valueStyle={{ color: '#1890ff', fontSize: 20 }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="制作中"
                  value={statistics.preparing || 0}
                  valueStyle={{ color: '#722ed1', fontSize: 20 }}
                />
              </Col>
              <Col span={6}>
                <Statistic
                  title="待上餐"
                  value={statistics.ready || 0}
                  valueStyle={{ color: '#faad14', fontSize: 20 }}
                />
              </Col>
            </Row>
          </Card>
        </Col>
        <Col span={12}>
          <Card 
            title={<span><FireOutlined style={{ color: '#ff6b35' }} /> 今日热销菜品 TOP5</span>}
            size="small"
          >
            {statistics.topDishes && statistics.topDishes.length > 0 ? (
              <List
                dataSource={statistics.topDishes}
                renderItem={(item, index) => (
                  <List.Item key={item.dishId}>
                    <List.Item.Meta
                      avatar={<span style={{ 
                        fontWeight: 'bold', 
                        color: index < 3 ? '#ff6b35' : '#999',
                        fontSize: 18
                      }}>{index + 1}</span>}
                      title={item.dishName}
                      description={
                        <div style={{ width: '100%' }}>
                          <Progress 
                            percent={maxDishQuantity > 0 ? (item.quantity / maxDishQuantity) * 100 : 0}
                            showInfo={false}
                            size="small"
                            strokeColor="#ff6b35"
                            style={{ marginBottom: 4 }}
                          />
                          <span style={{ fontSize: 12, color: '#999' }}>
                            销量: {item.quantity || 0}份 | 收入: ¥{(item.totalAmount || 0).toFixed(2)}
                          </span>
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', color: '#999', padding: '20px 0' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
      </Row>

      <Card title="最近订单">
        <Table
          columns={orderColumns}
          dataSource={recentOrders}
          rowKey="_id"
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  );
}

export default Dashboard;
