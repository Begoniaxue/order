import React, { useState, useEffect } from 'react';
import {
  Card, Button, Modal, Form, Input, InputNumber, Select,
  Tag, message, Space, Popconfirm, Tabs, Row, Col, Switch,
  DatePicker, Checkbox, Table, Transfer, Avatar
} from 'antd';
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  StopOutlined, PlayCircleOutlined, SendOutlined,
  GiftOutlined, CalendarOutlined, UserOutlined,
  MinusOutlined, PercentageOutlined, CoffeeOutlined
} from '@ant-design/icons';
import request from '../utils/request';
import dayjs from 'dayjs';

const { Option } = Select;
const { TabPane } = Tabs;
const { RangePicker } = DatePicker;
const { TextArea } = Input;

function CouponTemplates() {
  const [coupons, setCoupons] = useState([]);
  const [filteredCoupons, setFilteredCoupons] = useState([]);
  const [members, setMembers] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [modalVisible, setModalVisible] = useState(false);
  const [sendModalVisible, setSendModalVisible] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [currentCoupon, setCurrentCoupon] = useState(null);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  const [sendForm] = Form.useForm();
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [targetKeys, setTargetKeys] = useState([]);

  useEffect(() => {
    loadCoupons();
    loadMembers();
  }, []);

  useEffect(() => {
    filterCoupons();
  }, [activeTab, coupons]);

  const loadCoupons = async () => {
    try {
      const response = await request.get('/coupon-templates');
      setCoupons(response.data || []);
    } catch (error) {
      console.error('加载优惠券失败:', error);
    }
  };

  const loadMembers = async () => {
    try {
      const response = await request.get('/members');
      setMembers(response.data || []);
    } catch (error) {
      console.error('加载会员列表失败:', error);
    }
  };

  const filterCoupons = () => {
    if (activeTab === 'all') {
      setFilteredCoupons(coupons);
    } else {
      setFilteredCoupons(coupons.filter(c => c.type === activeTab));
    }
  };

  const handleAdd = () => {
    setEditingCoupon(null);
    form.resetFields();
    form.setFieldsValue({ type: 'fixed' });
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingCoupon(record);
    form.setFieldsValue({
      ...record,
      validPeriod: record.startDate && record.endDate ? [dayjs(record.startDate), dayjs(record.endDate)] : null
    });
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await request.delete(`/coupon-templates/${id}`);
      message.success('删除成功');
      loadCoupons();
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleToggleStatus = async (record) => {
    try {
      const newStatus = record.status === 'active' ? 'inactive' : 'active';
      await request.put(`/coupon-templates/${record._id}`, { status: newStatus });
      message.success(newStatus === 'active' ? '优惠券已启用' : '优惠券已停用');
      loadCoupons();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleSend = (record) => {
    setCurrentCoupon(record);
    setTargetKeys([]);
    setSendModalVisible(true);
    sendForm.resetFields();
  };

  const handleSendSubmit = async (values) => {
    if (targetKeys.length === 0) {
      message.warning('请选择要发放的会员');
      return;
    }
    setLoading(true);
    try {
      await request.post('/coupons/grant', {
        templateId: currentCoupon._id,
        memberIds: targetKeys
      });
      message.success('发放成功');
      setSendModalVisible(false);
    } catch (error) {
      console.error('发放失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (values) => {
    setLoading(true);
    try {
      const couponData = {
        ...values,
        startTime: values.validPeriod?.[0]?.toDate(),
        endTime: values.validPeriod?.[1]?.toDate()
      };
      delete couponData.validPeriod;

      if (editingCoupon) {
        await request.put(`/coupons/templates/${editingCoupon._id}`, couponData);
        message.success('修改成功');
      } else {
        await request.post('/coupons/templates', couponData);
        message.success('添加成功');
      }
      setModalVisible(false);
      loadCoupons();
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (type) => {
    form.setFieldsValue({ type, value: type === 'discount' ? 0.9 : 10 });
  };

  const getTypeIcon = (type) => {
    const icons = {
      fixed: <MinusOutlined />,
      discount: <PercentageOutlined />,
      gift: <CoffeeOutlined />
    };
    return icons[type] || <GiftOutlined />;
  };

  const getTypeColor = (type) => {
    const colors = {
      fixed: '#ff6b35',
      discount: '#52c41a',
      gift: '#722ed1'
    };
    return colors[type] || '#ff6b35';
  };

  const getTypeText = (type) => {
    const texts = {
      fixed: '满减券',
      discount: '折扣券',
      gift: '赠菜券'
    };
    return texts[type] || '优惠券';
  };

  const getValueText = (coupon) => {
    if (coupon.type === 'fixed') {
      return `¥${coupon.value}`;
    } else if (coupon.type === 'discount') {
      return `${coupon.value * 10}折`;
    } else {
      return coupon.dishName || '赠菜';
    }
  };

  const memberData = members.map(m => ({
    key: m._id,
    title: m.nickname,
    description: m.phone,
    avatar: m.avatar
  }));

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>优惠券管理</div>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增优惠券
        </Button>
      </div>

      <Card style={{ marginTop: 16, padding: '0 24px' }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="全部" key="all" />
          <TabPane tab="满减券" key="fixed" />
          <TabPane tab="折扣券" key="discount" />
          <TabPane tab="赠菜券" key="gift" />
        </Tabs>
      </Card>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        {filteredCoupons.map(coupon => (
          <Col span={8} key={coupon._id}>
            <Card
              hoverable
              bodyStyle={{ padding: 0 }}
              style={{ borderRadius: 12, overflow: 'hidden' }}
            >
              <div style={{
                background: `linear-gradient(135deg, ${getTypeColor(coupon.type)} 0%, ${getTypeColor(coupon.type)}dd 100%)`,
                padding: 16,
                color: '#fff',
                position: 'relative'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <Tag color="rgba(255,255,255,0.3)" style={{ marginBottom: 8 }}>
                      {getTypeIcon(coupon.type)} {getTypeText(coupon.type)}
                    </Tag>
                    <div style={{ fontSize: 28, fontWeight: 'bold', lineHeight: 1 }}>
                      {getValueText(coupon)}
                    </div>
                    <div style={{ fontSize: 12, opacity: 0.9, marginTop: 4 }}>
                      {coupon.name}
                    </div>
                  </div>
                  {coupon.status !== 'active' && (
                    <Tag color="red" style={{ position: 'absolute', top: 16, right: 16 }}>
                      已停用
                    </Tag>
                  )}
                </div>

                {coupon.minAmount > 0 && (
                  <div style={{ fontSize: 12, opacity: 0.8, marginTop: 12 }}>
                    满 ¥{coupon.minAmount} 可用
                  </div>
                )}
              </div>

              <div style={{ padding: '12px 16px', background: '#fafafa' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, color: '#999' }}>
                  <span>
                    <CalendarOutlined style={{ marginRight: 4 }} />
                    {coupon.startDate && coupon.endDate
                      ? `${dayjs(coupon.startDate).format('YYYY-MM-DD')} 至 ${dayjs(coupon.endDate).format('YYYY-MM-DD')}`
                      : '永久有效'
                    }
                  </span>
                  {coupon.isPointsExchange && (
                    <span style={{ color: '#faad14' }}>
                      {coupon.pointsNeeded} 积分兑换
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space size="small">
                    <Switch
                      size="small"
                      checked={coupon.status === 'active'}
                      onChange={() => handleToggleStatus(coupon)}
                      checkedChildren="启用"
                      unCheckedChildren="停用"
                    />
                  </Space>
                  <Space size="small">
                    <Button
                      type="text"
                      size="small"
                      icon={<SendOutlined />}
                      onClick={() => handleSend(coupon)}
                    >
                      发放
                    </Button>
                    <Button
                      type="text"
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleEdit(coupon)}
                    />
                    <Popconfirm
                      title="确定要删除这个优惠券吗？"
                      onConfirm={() => handleDelete(coupon._id)}
                      okText="确定"
                      cancelText="取消"
                    >
                      <Button
                        type="text"
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                      />
                    </Popconfirm>
                  </Space>
                </div>
              </div>
            </Card>
          </Col>
        ))}
      </Row>

      <Modal
        title={editingCoupon ? '编辑优惠券' : '新增优惠券'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={550}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          initialValues={{
            minAmount: 0,
            isPointsExchange: false,
            pointsNeeded: 0,
            status: 'active'
          }}
        >
          <Form.Item
            name="type"
            label="优惠券类型"
            rules={[{ required: true, message: '请选择类型' }]}
          >
            <Select onChange={handleTypeChange}>
              <Option value="fixed">满减券</Option>
              <Option value="discount">折扣券</Option>
              <Option value="gift">赠菜券</Option>
            </Select>
          </Form.Item>

          <Form.Item
            name="name"
            label="优惠券名称"
            rules={[{ required: true, message: '请输入名称' }]}
          >
            <Input placeholder="请输入优惠券名称" />
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prev, curr) => prev.type !== curr.type}
          >
            {({ getFieldValue }) => {
              const type = getFieldValue('type');
              return (
                <>
                  {type === 'fixed' && (
                    <Form.Item
                      name="value"
                      label="面值"
                      rules={[{ required: true, message: '请输入面值' }]}
                    >
                      <InputNumber
                        min={0}
                        step={0.01}
                        style={{ width: '100%' }}
                        placeholder="请输入面值金额"
                        prefix="¥"
                      />
                    </Form.Item>
                  )}
                  {type === 'discount' && (
                    <Form.Item
                      name="value"
                      label="折扣"
                      rules={[{ required: true, message: '请输入折扣' }]}
                    >
                      <InputNumber
                        min={0.1}
                        max={0.99}
                        step={0.01}
                        style={{ width: '100%' }}
                        placeholder="请输入折扣，如：0.8表示8折"
                      />
                    </Form.Item>
                  )}
                  {type === 'gift' && (
                    <Form.Item
                      name="dishName"
                      label="赠送菜品"
                      rules={[{ required: true, message: '请输入菜品名称' }]}
                    >
                      <Input placeholder="请输入赠送菜品名称" />
                    </Form.Item>
                  )}
                </>
              );
            }}
          </Form.Item>

          <Form.Item
            name="minAmount"
            label="使用门槛"
            rules={[{ required: true, message: '请输入使用门槛' }]}
          >
            <InputNumber
              min={0}
              step={0.01}
              style={{ width: '100%' }}
              placeholder="0表示无门槛"
              prefix="¥"
            />
          </Form.Item>

          <Form.Item
            name="validPeriod"
            label="有效期"
          >
            <RangePicker
              style={{ width: '100%' }}
              placeholder={['开始日期', '结束日期']}
            />
            <div style={{ color: '#999', fontSize: 12, marginTop: 4 }}>
              不选择则表示永久有效
            </div>
          </Form.Item>

          <Form.Item
            name="isPointsExchange"
            label="是否支持积分兑换"
            valuePropName="checked"
          >
            <Switch />
          </Form.Item>

          <Form.Item
            noStyle
            shouldUpdate={(prev, curr) => prev.isPointsExchange !== curr.isPointsExchange}
          >
            {({ getFieldValue }) => {
              return getFieldValue('isPointsExchange') && (
                <Form.Item
                  name="pointsNeeded"
                  label="所需积分"
                  rules={[{ required: true, message: '请输入所需积分' }]}
                >
                  <InputNumber
                    min={1}
                    style={{ width: '100%' }}
                    placeholder="请输入兑换所需积分"
                  />
                </Form.Item>
              );
            }}
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            valuePropName="checked"
            getValueFromProps={(props) => props.value === 'active'}
            getValueFromEvent={(checked) => checked ? 'active' : 'inactive'}
          >
            <Switch checkedChildren="启用" unCheckedChildren="禁用" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              {editingCoupon ? '保存修改' : '新增优惠券'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="发放优惠券"
        open={sendModalVisible}
        onCancel={() => setSendModalVisible(false)}
        footer={null}
        width={700}
      >
        {currentCoupon && (
          <>
            <div style={{ marginBottom: 16, padding: 16, background: '#f5f5f5', borderRadius: 8 }}>
              <div style={{ fontWeight: 'bold', marginBottom: 8 }}>
                优惠券信息
              </div>
              <div>
                <Tag color={getTypeColor(currentCoupon.type)}>
                  {getTypeText(currentCoupon.type)}
                </Tag>
                <span style={{ marginLeft: 8 }}>{currentCoupon.name}</span>
                <span style={{ marginLeft: 8, color: '#ff6b35', fontWeight: 'bold' }}>
                  {getValueText(currentCoupon)}
                </span>
              </div>
            </div>

            <Form
              form={sendForm}
              layout="vertical"
              onFinish={handleSendSubmit}
            >
              <Form.Item label="选择会员">
                <Transfer
                  dataSource={memberData}
                  titles={['可选会员', '已选会员']}
                  targetKeys={targetKeys}
                  onChange={setTargetKeys}
                  render={item => (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Avatar size={24} src={item.avatar} icon={<UserOutlined />} />
                      <span>{item.title}</span>
                      <span style={{ color: '#999' }}>({item.description})</span>
                    </div>
                  )}
                  listStyle={{
                    width: '100%',
                    height: 300
                  }}
                />
              </Form.Item>

              <Form.Item>
                <Button type="primary" htmlType="submit" loading={loading} block icon={<SendOutlined />}>
                  批量发放
                </Button>
              </Form.Item>
            </Form>
          </>
        )}
      </Modal>
    </div>
  );
}

export default CouponTemplates;
